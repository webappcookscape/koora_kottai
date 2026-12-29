const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');
const config = require('../config/env');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { formatDateOnly } = require('../utils/helpers');
const { sendOtpEmail, isSmtpConfigured } = require('../services/emailService');
const { otpRequestSchema, otpVerifySchema } = require('../validators/schemas');

function resolveTarget(payload) {
  const email = payload.email ? payload.email.trim().toLowerCase() : '';
  const phone = payload.phone ? payload.phone.trim().replace(/[^\d+]/g, '') : '';
  const rawId = payload.identifier ? String(payload.identifier).trim() : '';

  let channel = payload.channel || (email ? 'EMAIL' : 'PHONE');
  let identifier = '';

  if (channel === 'EMAIL' && email) {
    identifier = email;
  } else if (channel === 'PHONE' && phone) {
    identifier = phone;
  } else if (rawId) {
    if (rawId.includes('@')) {
      channel = 'EMAIL';
      identifier = rawId.toLowerCase();
    } else {
      channel = 'PHONE';
      identifier = rawId.replace(/[^\d+]/g, '');
    }
  } else if (email) {
    channel = 'EMAIL';
    identifier = email;
  } else if (phone) {
    channel = 'PHONE';
    identifier = phone;
  }

  return { channel, identifier, email, phone };
}

function generateOtp() {
  return String(crypto.randomInt(100000, 999999));
}

const requestOtp = asyncHandler(async (req, res) => {
  const payload = otpRequestSchema.parse(req.body);
  const { channel, identifier } = resolveTarget(payload);

  if (!identifier) {
    throw new AppError('Please enter your email address or mobile number.', 400, 'IDENTIFIER_REQUIRED');
  }
  if (channel === 'EMAIL' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)) {
    throw new AppError('Please enter a valid email address.', 400, 'INVALID_EMAIL');
  }
  if (channel === 'PHONE' && identifier.replace(/\D/g, '').length < 8) {
    throw new AppError('Please enter a valid mobile number (at least 8 digits).', 400, 'INVALID_PHONE');
  }

  // Invalidate prior active OTPs
  await prisma.otpVerification.updateMany({
    where: { identifier, channel, consumedAt: null },
    data: { consumedAt: new Date() },
  });

  const otp = generateOtp();
  const otpHash = await bcrypt.hash(otp, 10);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.otpVerification.create({
    data: { identifier, channel, otpHash, expiresAt },
  });

  let delivered = false;
  if (channel === 'EMAIL') {
    const emailRes = await sendOtpEmail({ email: identifier, otp });
    delivered = Boolean(emailRes?.sent);
  } else {
    console.log(`[DEMO SMS OTP] To: ${identifier} | Code: ${otp}`);
  }

  const exposeDemoOtp =
    !delivered &&
    (config.paymentMode === 'DEMO' ||
      config.nodeEnv !== 'production' ||
      channel === 'PHONE' ||
      !isSmtpConfigured());

  res.json({
    success: true,
    message: delivered
      ? `A 6-digit OTP has been sent to ${identifier}.`
      : `Demo Mode: OTP generated for ${identifier}.`,
    data: {
      channel,
      identifier,
      expiresInSeconds: 600,
      delivered,
      ...(exposeDemoOtp ? { demoOtp: otp } : {}),
    },
  });
});

const verifyOtp = asyncHandler(async (req, res) => {
  const payload = otpVerifySchema.parse(req.body);
  const { channel, identifier, email, phone } = resolveTarget(payload);

  const record = await prisma.otpVerification.findFirst({
    where: {
      identifier,
      channel,
      consumedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!record) {
    throw new AppError('OTP is invalid or has expired. Please request a new code.', 400, 'OTP_EXPIRED');
  }

  if (record.attempts >= 5) {
    await prisma.otpVerification.update({
      where: { id: record.id },
      data: { consumedAt: new Date() },
    });
    throw new AppError('Too many wrong attempts. Please request a new OTP.', 429, 'OTP_LOCKED');
  }

  const valid = await bcrypt.compare(String(payload.otp).trim(), record.otpHash);
  if (!valid) {
    await prisma.otpVerification.update({
      where: { id: record.id },
      data: { attempts: { increment: 1 } },
    });
    throw new AppError('Incorrect OTP code. Please try again.', 400, 'OTP_INVALID');
  }

  await prisma.otpVerification.update({
    where: { id: record.id },
    data: { consumedAt: new Date() },
  });

  const finalEmail = email || (channel === 'EMAIL' ? identifier : null);
  const finalPhone = phone || (channel === 'PHONE' ? identifier : null);
  const finalName = payload.fullName && payload.fullName.trim() ? payload.fullName.trim() : 'Guest';

  const lookupOr = [];
  if (finalEmail) lookupOr.push({ email: finalEmail });
  if (finalPhone) lookupOr.push({ phone: finalPhone });

  let customer = await prisma.customer.findFirst({
    where: { OR: lookupOr },
    orderBy: { createdAt: 'desc' },
  });

  if (!customer) {
    customer = await prisma.customer.create({
      data: {
        fullName: finalName,
        email: finalEmail,
        phone: finalPhone,
        isVerified: true,
        lastLoginAt: new Date(),
      },
    });
  } else {
    customer = await prisma.customer.update({
      where: { id: customer.id },
      data: {
        isVerified: true,
        lastLoginAt: new Date(),
        ...(finalName !== 'Guest' ? { fullName: finalName } : {}),
        ...(finalEmail ? { email: finalEmail } : {}),
        ...(finalPhone ? { phone: finalPhone } : {}),
      },
    });
  }

  const token = jwt.sign(
    { sub: customer.id, type: 'CUSTOMER', channel },
    config.jwtSecret,
    { expiresIn: '7d' }
  );

  res.json({
    success: true,
    message: 'Signed in successfully!',
    data: {
      token,
      customer: {
        id: customer.id,
        fullName: customer.fullName,
        email: customer.email,
        phone: customer.phone,
        isVerified: customer.isVerified,
      },
    },
  });
});

const getCustomerMe = asyncHandler(async (req, res) => {
  res.json({ success: true, data: req.customer });
});

const updateCustomerProfile = asyncHandler(async (req, res) => {
  const { fullName, email, phone } = req.body;
  const updated = await prisma.customer.update({
    where: { id: req.customer.id },
    data: {
      ...(fullName ? { fullName: String(fullName).trim() } : {}),
      ...(email ? { email: String(email).trim().toLowerCase() } : {}),
      ...(phone ? { phone: String(phone).trim() } : {}),
    },
    select: { id: true, fullName: true, email: true, phone: true, isVerified: true },
  });
  res.json({ success: true, message: 'Profile updated.', data: updated });
});

const getMyBookings = asyncHandler(async (req, res) => {
  const orConditions = [{ customerId: req.customer.id }];
  if (req.customer.email) orConditions.push({ customer: { email: req.customer.email } });
  if (req.customer.phone) orConditions.push({ customer: { phone: req.customer.phone } });

  const bookings = await prisma.booking.findMany({
    where: { OR: orConditions },
    orderBy: { createdAt: 'desc' },
    include: {
      slot: { select: { name: true, bookingModel: true, startTime: true, endTime: true } },
      payments: { orderBy: { createdAt: 'desc' }, take: 2 },
    },
  });

  res.json({
    success: true,
    data: bookings.map((b) => ({
      ...b,
      bookingDate: formatDateOnly(b.bookingDate),
      checkOutDate: formatDateOnly(b.checkOutDate),
      totalAmount: Number(b.totalAmount),
      advanceAmount: Number(b.advanceAmount),
      remainingAmount: Number(b.remainingAmount),
      payments: b.payments.map((p) => ({ ...p, amount: Number(p.amount) })),
    })),
  });
});

module.exports = {
  requestOtp,
  verifyOtp,
  getCustomerMe,
  updateCustomerProfile,
  getMyBookings,
};
