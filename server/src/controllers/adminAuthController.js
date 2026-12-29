const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const prisma = require('../config/prisma');
const config = require('../config/env');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { loginSchema, forgotPasswordSchema } = require('../validators/schemas');
const { logAdminActivity } = require('../services/auditService');

const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);

  const admin = await prisma.adminUser.findUnique({
    where: { email: email.toLowerCase() },
  });

  if (!admin || !admin.isActive) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const valid = await bcrypt.compare(password, admin.passwordHash);
  if (!valid) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  await prisma.adminUser.update({
    where: { id: admin.id },
    data: { lastLoginAt: new Date() },
  });

  const token = jwt.sign(
    { sub: admin.id, role: admin.role, email: admin.email },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );

  await logAdminActivity({
    adminId: admin.id,
    action: 'ADMIN_LOGIN',
    entityType: 'AdminUser',
    entityId: admin.id,
    details: { email: admin.email },
    req,
  });

  res.json({
    success: true,
    message: 'Signed in successfully.',
    data: {
      token,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    },
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, data: req.admin });
});

const adminLogout = asyncHandler(async (req, res) => {
  await logAdminActivity({
    adminId: req.admin?.id,
    action: 'ADMIN_LOGOUT',
    entityType: 'AdminUser',
    entityId: req.admin?.id,
    req,
  });
  res.json({ success: true, message: 'Logged out successfully.' });
});

const forgotPasswordDemo = asyncHandler(async (req, res) => {
  const { email } = forgotPasswordSchema.parse(req.body);
  const admin = await prisma.adminUser.findUnique({
    where: { email: email.toLowerCase() },
  });

  if (admin) {
    const token = crypto.randomBytes(20).toString('hex');
    await prisma.adminUser.update({
      where: { id: admin.id },
      data: {
        resetToken: token,
        resetTokenExp: new Date(Date.now() + 30 * 60 * 1000),
      },
    });
  }

  // Always return neutral response to prevent account enumeration
  res.json({
    success: true,
    message:
      'Demo mode: If this email matches an active admin account, a password reset link would be sent via SMTP. Contact your system administrator or re-run seed to reset credentials.',
  });
});

module.exports = {
  adminLogin,
  getMe,
  adminLogout,
  forgotPasswordDemo,
};
