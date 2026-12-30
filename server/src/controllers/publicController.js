const { Prisma } = require('@prisma/client');
const prisma = require('../config/prisma');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const {
  parseDateOnly,
  formatDateOnly,
  getTodayIST,
  addDays,
  generateBookingReference,
} = require('../utils/helpers');
const {
  BLOCKING_BOOKING_STATUSES,
  releaseExpiredHolds,
  isModelEnabled,
  getAvailabilityForDate,
  getAvailabilityCalendar,
} = require('../services/availabilityService');
const { calculateBookingPrice } = require('../services/pricingService');
const { initiatePayment, processDemoOutcome, getPaymentMode } = require('../services/paymentService');
const { sendBookingEmails } = require('../services/emailService');
const {
  createBookingSchema,
  demoPaymentSchema,
  lookupBookingSchema,
} = require('../validators/schemas');

// Safe public projection of ResortSettings (never exposes ownerNotificationEmail)
function sanitizePublicSettings(settings) {
  if (!settings) return null;
  const { ownerNotificationEmail, ...safe } = settings;
  return {
    ...safe,
    advancePaymentValue: Number(safe.advancePaymentValue),
    taxPercentage: Number(safe.taxPercentage),
    cleaningOrServiceFee: Number(safe.cleaningOrServiceFee),
    paymentMode: getPaymentMode(),
  };
}

const getPublicResortData = asyncHandler(async (_req, res) => {
  const [settings, gallery, facilities, slots] = await Promise.all([
    prisma.resortSettings.findFirst(),
    prisma.resortGallery.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] }),
    prisma.facility.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    }),
    prisma.bookingSlot.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { startTime: 'asc' }],
    }),
  ]);

  res.json({
    success: true,
    data: {
      settings: sanitizePublicSettings(settings),
      gallery,
      facilities,
      slots: slots
        .filter((s) => isModelEnabled(settings, s.bookingModel))
        .map((s) => ({
          ...s,
          basePrice: Number(s.basePrice),
          extraAdultPrice: Number(s.extraAdultPrice),
          extraChildPrice: Number(s.extraChildPrice),
          weekendPrice: s.weekendPrice !== null ? Number(s.weekendPrice) : null,
          holidayPrice: s.holidayPrice !== null ? Number(s.holidayPrice) : null,
        })),
      paymentMode: getPaymentMode(),
    },
  });
});

const getPublicGallery = asyncHandler(async (_req, res) => {
  const gallery = await prisma.resortGallery.findMany({
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  });
  res.json({ success: true, data: gallery });
});

const getPublicFacilities = asyncHandler(async (_req, res) => {
  const facilities = await prisma.facility.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  });
  res.json({ success: true, data: facilities });
});

const getAvailability = asyncHandler(async (req, res) => {
  const dateStr = req.query.date || getTodayIST();
  const adults = Math.max(1, parseInt(req.query.adults || '2', 10) || 2);
  const children = Math.max(0, parseInt(req.query.children || '0', 10) || 0);

  if (!parseDateOnly(dateStr)) {
    throw new AppError('Invalid date format. Please use YYYY-MM-DD.', 400, 'INVALID_DATE');
  }

  const data = await getAvailabilityForDate({ dateStr, adults, children, includeClosed: false });
  res.json({ success: true, data });
});

const getCalendarAvailability = asyncHandler(async (req, res) => {
  const startDateStr = req.query.start || getTodayIST();
  const endDateStr = req.query.end || addDays(startDateStr, 45);
  const guests = Math.max(1, parseInt(req.query.guests || '2', 10) || 2);

  if (!parseDateOnly(startDateStr) || !parseDateOnly(endDateStr)) {
    throw new AppError('Invalid start or end date format (YYYY-MM-DD).', 400, 'INVALID_DATE');
  }

  const days = await getAvailabilityCalendar({ startDateStr, endDateStr, guests });
  res.json({ success: true, data: { start: startDateStr, end: endDateStr, guests, days } });
});

/**
 * Create a booking with PostgreSQL SERIALIZABLE transaction to strictly prevent
 * double-booking or over-capacity bookings when two guests book concurrently.
 */
const createBooking = asyncHandler(async (req, res) => {
  const payload = createBookingSchema.parse(req.body);
  const dateObj = parseDateOnly(payload.date);
  if (!dateObj) {
    throw new AppError('Invalid booking date.', 400, 'INVALID_DATE');
  }
  const today = getTodayIST();
  if (payload.date < today) {
    throw new AppError('Cannot create a booking for a past date.', 400, 'PAST_DATE');
  }

  const totalGuests = payload.adults + payload.children;
  const checkOutObj = payload.checkOutDate ? parseDateOnly(payload.checkOutDate) : null;

  const created = await prisma.$transaction(
    async (tx) => {
      // Release any expired holds inside the transaction first
      await releaseExpiredHolds(tx);

      const settings = await tx.resortSettings.findFirst();
      const slot = await tx.bookingSlot.findUnique({ where: { id: payload.slotId } });
      if (!slot || !slot.isActive) {
        throw new AppError('Selected slot is not available.', 404, 'SLOT_NOT_FOUND');
      }
      if (!isModelEnabled(settings, slot.bookingModel)) {
        throw new AppError('This booking model is currently disabled by the resort.', 400, 'MODEL_DISABLED');
      }

      // Enforce proper weekday / weekend date matching for Overnight Stay packages
      const dow = dateObj.getUTCDay(); // 0=Sun..6=Sat
      const isWeekendDay = dow === 0 || dow === 6;
      if (slot.code === 'OVERNIGHT_WEEKDAY' && isWeekendDay) {
        throw new AppError(
          'Overnight Stay — Weekday (₹21,000) is only valid for Monday to Friday. Please choose a weekday date or select the Weekend package.',
          400,
          'WEEKDAY_ONLY'
        );
      }
      if (slot.code === 'OVERNIGHT_WEEKEND' && !isWeekendDay) {
        throw new AppError(
          'Overnight Stay — Weekend (₹27,000) is only valid for Saturday and Sunday. Please choose a weekend date or select the Weekday package.',
          400,
          'WEEKEND_ONLY'
        );
      }

      // Check weekly open day
      const override = await tx.availability.findUnique({
        where: { date_slotId: { date: dateObj, slotId: slot.id } },
      });

      const weeklyOpen =
        (!settings?.weeklyOpenDays?.length || settings.weeklyOpenDays.includes(dow)) &&
        (!slot.activeDays?.length || slot.activeDays.includes(dow));

      if (override?.status === 'CLOSED') {
        throw new AppError(override.reason || 'This slot is closed on the selected date.', 409, 'SLOT_CLOSED');
      }
      if (override?.status === 'MAINTENANCE') {
        throw new AppError(override.reason || 'This slot is blocked for maintenance.', 409, 'SLOT_MAINTENANCE');
      }
      if (override?.status === 'BOOKED') {
        throw new AppError('This slot is already fully booked.', 409, 'SLOT_FULL');
      }
      if (!weeklyOpen && override?.status !== 'AVAILABLE') {
        throw new AppError('The stay is closed on this day of the week.', 409, 'DAY_CLOSED');
      }

      // Acquire row-level advisory lock keyed on (date + slotId) to serialize concurrent requests
      const lockKey = `${payload.date}:${slot.id}`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

      const maxGuests = override?.customMaxGuests ?? slot.maxGuests;
      const now = new Date();

      const existingBookings = await tx.booking.findMany({
        where: {
          bookingDate: dateObj,
          slotId: slot.id,
          status: { in: BLOCKING_BOOKING_STATUSES },
        },
        select: { id: true, totalGuests: true, status: true, holdExpiresAt: true },
      });

      const activeHolds = await tx.slotReservation.findMany({
        where: {
          date: dateObj,
          slotId: slot.id,
          isReleased: false,
          expiresAt: { gt: now },
        },
        select: { bookingId: true, guests: true },
      });

      const holdBookingIds = new Set(activeHolds.map((h) => h.bookingId).filter(Boolean));
      // Exclusive single-property rule: only 1 active booking or hold per date & slot
      const activeBookingExists = existingBookings.some((b) => {
        if (b.status === 'PENDING_PAYMENT') {
          if (holdBookingIds.has(b.id)) return false;
          return !b.holdExpiresAt || new Date(b.holdExpiresAt) > now;
        }
        return true;
      });
      if (activeBookingExists || activeHolds.length > 0) {
        throw new AppError(
          'This private stay package is already booked or temporarily held for the selected date. Please pick another date or package.',
          409,
          'SLOT_ALREADY_RESERVED'
        );
      }

      if (totalGuests > maxGuests) {
        throw new AppError(
          `Maximum ${maxGuests} guests allowed for this package.`,
          409,
          'CAPACITY_EXCEEDED'
        );
      }

      // Calculate authoritative price on server
      const pricing = await calculateBookingPrice({
        slot,
        dateStr: payload.date,
        adults: payload.adults,
        children: payload.children,
        availabilityOverride: override,
        settings,
      });

      // Find or create customer (prefer authenticated OTP customer if present)
      let customer = null;
      if (req.customer?.id) {
        customer = await tx.customer.update({
          where: { id: req.customer.id },
          data: {
            fullName: payload.customerName,
            email: payload.customerEmail.toLowerCase(),
            phone: payload.customerPhone,
          },
        });
      } else {
        customer = await tx.customer.findFirst({
          where: {
            email: payload.customerEmail.toLowerCase(),
            phone: payload.customerPhone,
          },
        });
        if (!customer) {
          customer = await tx.customer.create({
            data: {
              fullName: payload.customerName,
              email: payload.customerEmail.toLowerCase(),
              phone: payload.customerPhone,
            },
          });
        } else if (customer.fullName !== payload.customerName) {
          customer = await tx.customer.update({
            where: { id: customer.id },
            data: { fullName: payload.customerName },
          });
        }
      }

      const holdMinutes = settings?.slotHoldMinutes || 15;
      const holdExpiresAt = new Date(Date.now() + holdMinutes * 60 * 1000);

      let reference = generateBookingReference();
      const exists = await tx.booking.findUnique({ where: { reference } });
      if (exists) reference = `${reference}-${Math.floor(10 + Math.random() * 89)}`;

      const booking = await tx.booking.create({
        data: {
          reference,
          customerId: customer.id,
          slotId: slot.id,
          bookingModel: slot.bookingModel,
          bookingDate: dateObj,
          checkOutDate: checkOutObj,
          startTime: slot.startTime,
          endTime: slot.endTime,
          adults: payload.adults,
          children: payload.children,
          totalGuests,
          specialRequests: payload.specialRequests || '',
          baseAmount: pricing.baseAmount,
          guestChargeAmount: pricing.guestChargeAmount,
          additionalCharges: pricing.additionalCharges,
          discountAmount: pricing.discountAmount,
          taxAmount: pricing.taxAmount,
          totalAmount: pricing.totalAmount,
          advanceAmount: pricing.advanceAmount,
          remainingAmount: pricing.remainingAmount,
          balancePaymentMode: payload.balancePaymentMode || 'ONLINE',
          pricingSummaryJson: pricing,
          isDemoPricing: pricing.isDemoPricing,
          status: 'PENDING_PAYMENT',
          paymentStatus: 'PENDING',
          holdExpiresAt,
        },
        include: { customer: true, slot: true },
      });

      await tx.slotReservation.create({
        data: {
          slotId: slot.id,
          bookingId: booking.id,
          date: dateObj,
          guests: totalGuests,
          sessionKey: reference,
          expiresAt: holdExpiresAt,
          isReleased: false,
        },
      });

      // Initialize pending payment record
      const payInit = await initiatePayment({
        booking,
        amount: pricing.advanceAmount > 0 ? pricing.advanceAmount : pricing.totalAmount,
      });

      const payment = await tx.payment.create({
        data: {
          bookingId: booking.id,
          paymentReference: payInit.paymentReference,
          gatewayOrderId: payInit.gatewayOrderId,
          mode: payInit.mode,
          amount: payInit.amount,
          currency: payInit.currency,
          status: payInit.status,
          paymentMethod: payInit.paymentMethod,
          metadata: payInit.metadata,
        },
      });

      return { booking, payment, pricing };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      timeout: 15000,
    }
  );

  res.status(201).json({
    success: true,
    message: 'Booking created and slot temporarily reserved. Complete payment to confirm.',
    data: {
      booking: {
        ...created.booking,
        bookingDate: formatDateOnly(created.booking.bookingDate),
        checkOutDate: formatDateOnly(created.booking.checkOutDate),
        baseAmount: Number(created.booking.baseAmount),
        guestChargeAmount: Number(created.booking.guestChargeAmount),
        additionalCharges: Number(created.booking.additionalCharges),
        discountAmount: Number(created.booking.discountAmount),
        taxAmount: Number(created.booking.taxAmount),
        totalAmount: Number(created.booking.totalAmount),
        advanceAmount: Number(created.booking.advanceAmount),
        remainingAmount: Number(created.booking.remainingAmount),
      },
      payment: {
        ...created.payment,
        amount: Number(created.payment.amount),
      },
      paymentMode: getPaymentMode(),
    },
  });
});

const getBookingById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: {
      customer: { select: { id: true, fullName: true, email: true, phone: true } },
      slot: true,
      payments: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!booking) {
    throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
  }

  res.json({
    success: true,
    data: {
      ...booking,
      bookingDate: formatDateOnly(booking.bookingDate),
      checkOutDate: formatDateOnly(booking.checkOutDate),
      baseAmount: Number(booking.baseAmount),
      guestChargeAmount: Number(booking.guestChargeAmount),
      additionalCharges: Number(booking.additionalCharges),
      discountAmount: Number(booking.discountAmount),
      taxAmount: Number(booking.taxAmount),
      totalAmount: Number(booking.totalAmount),
      advanceAmount: Number(booking.advanceAmount),
      remainingAmount: Number(booking.remainingAmount),
      payments: booking.payments.map((p) => ({ ...p, amount: Number(p.amount) })),
      paymentMode: getPaymentMode(),
    },
  });
});

const getBookingByReference = asyncHandler(async (req, res) => {
  const reference = String(req.params.reference || '').trim().toUpperCase();
  const booking = await prisma.booking.findUnique({
    where: { reference },
    include: {
      customer: { select: { id: true, fullName: true, email: true, phone: true } },
      slot: true,
      payments: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!booking) {
    throw new AppError('Booking reference not found.', 404, 'BOOKING_NOT_FOUND');
  }

  res.json({
    success: true,
    data: {
      ...booking,
      bookingDate: formatDateOnly(booking.bookingDate),
      checkOutDate: formatDateOnly(booking.checkOutDate),
      baseAmount: Number(booking.baseAmount),
      guestChargeAmount: Number(booking.guestChargeAmount),
      additionalCharges: Number(booking.additionalCharges),
      discountAmount: Number(booking.discountAmount),
      taxAmount: Number(booking.taxAmount),
      totalAmount: Number(booking.totalAmount),
      advanceAmount: Number(booking.advanceAmount),
      remainingAmount: Number(booking.remainingAmount),
      payments: booking.payments.map((p) => ({ ...p, amount: Number(p.amount) })),
      paymentMode: getPaymentMode(),
    },
  });
});

const lookupCustomerBooking = asyncHandler(async (req, res) => {
  const { reference, email } = lookupBookingSchema.parse(req.body);
  const booking = await prisma.booking.findUnique({
    where: { reference: reference.toUpperCase() },
    include: {
      customer: { select: { id: true, fullName: true, email: true, phone: true } },
      slot: true,
      payments: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!booking || booking.customer.email.toLowerCase() !== email.toLowerCase()) {
    throw new AppError('No booking matched that reference number and email address.', 404, 'BOOKING_NOT_FOUND');
  }

  res.json({
    success: true,
    data: {
      ...booking,
      bookingDate: formatDateOnly(booking.bookingDate),
      checkOutDate: formatDateOnly(booking.checkOutDate),
      baseAmount: Number(booking.baseAmount),
      guestChargeAmount: Number(booking.guestChargeAmount),
      additionalCharges: Number(booking.additionalCharges),
      discountAmount: Number(booking.discountAmount),
      taxAmount: Number(booking.taxAmount),
      totalAmount: Number(booking.totalAmount),
      advanceAmount: Number(booking.advanceAmount),
      remainingAmount: Number(booking.remainingAmount),
      payments: booking.payments.map((p) => ({ ...p, amount: Number(p.amount) })),
    },
  });
});

/**
 * Process DEMO payment outcome (SUCCESS | FAILED | CANCELLED).
 * Never marks a booking as paid unless outcome is SUCCESS.
 */
const processDemoPayment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { outcome, paymentMethod, balancePaymentMode, payType } = demoPaymentSchema.parse(req.body);

  if (getPaymentMode() !== 'DEMO') {
    throw new AppError('Demo payment endpoint is disabled outside DEMO mode.', 403, 'DEMO_DISABLED');
  }

  const result = await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id },
      include: { payments: { orderBy: { createdAt: 'desc' } }, customer: true, slot: true },
    });

    if (!booking) {
      throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');
    }
    if (booking.status === 'CONFIRMED' && booking.paymentStatus === 'SUCCESSFUL') {
      throw new AppError('This booking has already been paid and confirmed.', 409, 'ALREADY_PAID');
    }
    if (booking.status === 'CANCELLED' || booking.status === 'EXPIRED') {
      throw new AppError('This booking is cancelled or expired. Please start a new reservation.', 409, 'BOOKING_INACTIVE');
    }

    const isFullOnline = payType === 'FULL' && balancePaymentMode !== 'IN_PERSON';
    const amountDue = isFullOnline
      ? Number(booking.totalAmount)
      : Number(booking.advanceAmount) > 0
        ? Number(booking.advanceAmount)
        : Number(booking.totalAmount);

    let payment = booking.payments.find((p) => p.status === 'PENDING');
    if (!payment) {
      const init = await initiatePayment({ booking, amount: amountDue, paymentMethod });
      payment = await tx.payment.create({
        data: {
          bookingId: booking.id,
          paymentReference: init.paymentReference,
          gatewayOrderId: init.gatewayOrderId,
          mode: init.mode,
          amount: amountDue,
          currency: init.currency,
          status: 'PENDING',
          paymentMethod,
          metadata: init.metadata,
        },
      });
    } else if (Number(payment.amount) !== amountDue) {
      payment = await tx.payment.update({
        where: { id: payment.id },
        data: { amount: amountDue },
      });
    }

    const resolution = await processDemoOutcome({ payment, outcome, paymentMethod });

    const effectiveBalanceMode =
      balancePaymentMode ||
      (String(paymentMethod).startsWith('IN_PERSON') ? 'IN_PERSON' : booking.balancePaymentMode || 'ONLINE');

    const updatedPayment = await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: resolution.status,
        gatewayPaymentId: resolution.gatewayPaymentId,
        paymentMethod: resolution.paymentMethod,
        failureReason: resolution.failureReason,
        paidAt: resolution.paidAt,
        metadata: {
          ...(typeof payment.metadata === 'object' && payment.metadata ? payment.metadata : {}),
          outcome,
          payType: isFullOnline ? 'FULL' : 'DEPOSIT',
          balancePaymentMode: effectiveBalanceMode,
          processedAt: new Date().toISOString(),
        },
      },
    });

    const newRemaining =
      resolution.status === 'SUCCESSFUL' && isFullOnline
        ? 0
        : Number(booking.totalAmount) - (resolution.status === 'SUCCESSFUL' ? amountDue : 0);

    const updatedBooking = await tx.booking.update({
      where: { id: booking.id },
      data: {
        status: resolution.bookingStatus,
        paymentStatus: resolution.bookingPaymentStatus,
        balancePaymentMode: effectiveBalanceMode,
        remainingAmount: Math.max(0, newRemaining),
        confirmedAt: resolution.status === 'SUCCESSFUL' ? new Date() : booking.confirmedAt,
        holdExpiresAt: resolution.status === 'SUCCESSFUL' ? null : booking.holdExpiresAt,
      },
      include: { customer: true, slot: true },
    });

    // Release temporary hold on success (booking itself now holds the capacity)
    if (resolution.status === 'SUCCESSFUL') {
      await tx.slotReservation.updateMany({
        where: { bookingId: booking.id },
        data: { isReleased: true },
      });
    }

    return { updatedBooking, updatedPayment, outcome };
  });

  // Trigger emails asynchronously AFTER transaction commits so SMTP never blocks/duplicates bookings
  let emailResult = null;
  if (result.outcome === 'SUCCESS') {
    emailResult = await sendBookingEmails(result.updatedBooking.id);
  }

  res.json({
    success: true,
    message:
      result.outcome === 'SUCCESS'
        ? 'Demo payment successful! Your Koorakottai booking is confirmed.'
        : result.outcome === 'FAILED'
          ? 'Demo payment failed. Your booking remains pending—you can retry payment.'
          : 'Demo payment cancelled. No charge was made.',
    data: {
      booking: {
        ...result.updatedBooking,
        bookingDate: formatDateOnly(result.updatedBooking.bookingDate),
        totalAmount: Number(result.updatedBooking.totalAmount),
        advanceAmount: Number(result.updatedBooking.advanceAmount),
        remainingAmount: Number(result.updatedBooking.remainingAmount),
      },
      payment: {
        ...result.updatedPayment,
        amount: Number(result.updatedPayment.amount),
      },
      emailResult,
    },
  });
});

module.exports = {
  getPublicResortData,
  getPublicGallery,
  getPublicFacilities,
  getAvailability,
  getCalendarAvailability,
  createBooking,
  getBookingById,
  getBookingByReference,
  lookupCustomerBooking,
  processDemoPayment,
};
