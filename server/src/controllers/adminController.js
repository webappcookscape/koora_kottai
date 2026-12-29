const fs = require('fs');
const path = require('path');
const prisma = require('../config/prisma');
const config = require('../config/env');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const {
  parseDateOnly,
  formatDateOnly,
  getTodayIST,
  addDays,
  buildCsv,
  toNumber,
} = require('../utils/helpers');
const {
  getAvailabilityForDate,
  getAvailabilityCalendar,
  releaseExpiredHolds,
} = require('../services/availabilityService');
const { sendBookingEmails, isSmtpConfigured } = require('../services/emailService');
const { getPaymentMode } = require('../services/paymentService');
const { logAdminActivity } = require('../services/auditService');
const {
  bulkAvailabilitySchema,
  slotSchema,
  pricingRuleSchema,
  facilitySchema,
  bookingStatusUpdateSchema,
} = require('../validators/schemas');

// ============================================================================
// DASHBOARD & STATS
// ============================================================================
const getDashboardStats = asyncHandler(async (req, res) => {
  await releaseExpiredHolds();

  const todayStr = getTodayIST();
  const todayObj = parseDateOnly(todayStr);
  const fromDateStr = req.query.from || addDays(todayStr, -30);
  const toDateStr = req.query.to || addDays(todayStr, 30);
  const fromObj = parseDateOnly(fromDateStr);
  const toObj = parseDateOnly(toDateStr);

  const [
    totalBookings,
    todayBookings,
    upcomingBookings,
    completedBookings,
    cancelledBookings,
    pendingPaymentsCount,
    successfulPayments,
    recentBookings,
    upcomingList,
    todayAvailability,
    allRangeBookings,
  ] = await Promise.all([
    prisma.booking.count(),
    prisma.booking.count({ where: { bookingDate: todayObj, status: { notIn: ['CANCELLED', 'EXPIRED'] } } }),
    prisma.booking.count({
      where: {
        bookingDate: { gte: todayObj },
        status: { in: ['CONFIRMED', 'PENDING_CONFIRMATION', 'PENDING_PAYMENT'] },
      },
    }),
    prisma.booking.count({ where: { status: 'COMPLETED' } }),
    prisma.booking.count({ where: { status: { in: ['CANCELLED', 'REJECTED'] } } }),
    prisma.booking.count({ where: { paymentStatus: 'PENDING', status: { notIn: ['CANCELLED', 'EXPIRED'] } } }),
    prisma.payment.aggregate({
      where: { status: 'SUCCESSFUL' },
      _sum: { amount: true },
    }),
    prisma.booking.findMany({
      take: 8,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { fullName: true, email: true, phone: true } },
        slot: { select: { name: true, startTime: true, endTime: true } },
      },
    }),
    prisma.booking.findMany({
      where: {
        bookingDate: { gte: todayObj },
        status: { in: ['CONFIRMED', 'PENDING_CONFIRMATION'] },
      },
      take: 6,
      orderBy: { bookingDate: 'asc' },
      include: {
        customer: { select: { fullName: true, phone: true } },
        slot: { select: { name: true, startTime: true, endTime: true } },
      },
    }),
    getAvailabilityForDate({ dateStr: todayStr, adults: 1, children: 0, includeClosed: true }),
    prisma.booking.findMany({
      where: {
        bookingDate: { gte: fromObj, lte: toObj },
        status: { notIn: ['EXPIRED'] },
      },
      select: { bookingDate: true, status: true, totalAmount: true, paymentStatus: true },
      orderBy: { bookingDate: 'asc' },
    }),
  ]);

  // Build daily chart series
  const dailyMap = new Map();
  for (const b of allRangeBookings) {
    const d = formatDateOnly(b.bookingDate);
    if (!dailyMap.has(d)) {
      dailyMap.set(d, { date: d, bookings: 0, confirmed: 0, cancelled: 0, revenue: 0 });
    }
    const entry = dailyMap.get(d);
    entry.bookings += 1;
    if (b.status === 'CONFIRMED' || b.status === 'COMPLETED') entry.confirmed += 1;
    if (b.status === 'CANCELLED' || b.status === 'REJECTED') entry.cancelled += 1;
    if (b.paymentStatus === 'SUCCESSFUL') entry.revenue += Number(b.totalAmount);
  }

  const availableSlotsToday = todayAvailability.slots.filter((s) => s.status === 'AVAILABLE').length;

  res.json({
    success: true,
    data: {
      paymentMode: getPaymentMode(),
      smtpConfigured: isSmtpConfigured(),
      cards: {
        totalBookings,
        todayBookings,
        upcomingBookings,
        completedBookings,
        cancelledBookings,
        pendingPayments: pendingPaymentsCount,
        totalRevenue: toNumber(successfulPayments._sum.amount, 0),
        availableSlotsToday,
      },
      charts: {
        dailySeries: Array.from(dailyMap.values()),
      },
      recentBookings: recentBookings.map((b) => ({
        ...b,
        bookingDate: formatDateOnly(b.bookingDate),
        totalAmount: Number(b.totalAmount),
      })),
      upcomingReservations: upcomingList.map((b) => ({
        ...b,
        bookingDate: formatDateOnly(b.bookingDate),
        totalAmount: Number(b.totalAmount),
      })),
    },
  });
});

// ============================================================================
// BOOKINGS MANAGEMENT
// ============================================================================
const listBookings = asyncHandler(async (req, res) => {
  const { search, status, paymentStatus, date, from, to } = req.query;
  const where = {};

  if (status && status !== 'ALL') where.status = status;
  if (paymentStatus && paymentStatus !== 'ALL') where.paymentStatus = paymentStatus;
  if (date && parseDateOnly(date)) {
    where.bookingDate = parseDateOnly(date);
  } else if (from || to) {
    where.bookingDate = {};
    if (from && parseDateOnly(from)) where.bookingDate.gte = parseDateOnly(from);
    if (to && parseDateOnly(to)) where.bookingDate.lte = parseDateOnly(to);
  }

  if (search) {
    const q = String(search).trim();
    where.OR = [
      { reference: { contains: q, mode: 'insensitive' } },
      { customer: { fullName: { contains: q, mode: 'insensitive' } } },
      { customer: { email: { contains: q, mode: 'insensitive' } } },
      { customer: { phone: { contains: q, mode: 'insensitive' } } },
    ];
  }

  const bookings = await prisma.booking.findMany({
    where,
    orderBy: [{ createdAt: 'desc' }],
    include: {
      customer: true,
      slot: true,
      payments: { orderBy: { createdAt: 'desc' } },
    },
    take: 250,
  });

  res.json({
    success: true,
    data: bookings.map((b) => ({
      ...b,
      bookingDate: formatDateOnly(b.bookingDate),
      checkOutDate: formatDateOnly(b.checkOutDate),
      baseAmount: Number(b.baseAmount),
      guestChargeAmount: Number(b.guestChargeAmount),
      additionalCharges: Number(b.additionalCharges),
      discountAmount: Number(b.discountAmount),
      taxAmount: Number(b.taxAmount),
      totalAmount: Number(b.totalAmount),
      advanceAmount: Number(b.advanceAmount),
      remainingAmount: Number(b.remainingAmount),
      payments: b.payments.map((p) => ({ ...p, amount: Number(p.amount) })),
    })),
  });
});

const getBookingDetail = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: {
      customer: true,
      slot: true,
      payments: { orderBy: { createdAt: 'desc' } },
      emailNotifications: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!booking) throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');

  const logs = await prisma.adminActivityLog.findMany({
    where: { entityType: 'Booking', entityId: id },
    orderBy: { createdAt: 'desc' },
    include: { admin: { select: { name: true, email: true } } },
  });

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
      auditLogs: logs,
    },
  });
});

const updateBookingStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const payload = bookingStatusUpdateSchema.parse(req.body);

  const existing = await prisma.booking.findUnique({ where: { id } });
  if (!existing) throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');

  const updateData = { status: payload.status };
  if (payload.adminRemarks !== undefined) updateData.adminRemarks = payload.adminRemarks;
  if (payload.cancellationReason !== undefined) updateData.cancellationReason = payload.cancellationReason;
  if (payload.status === 'CONFIRMED') updateData.confirmedAt = new Date();
  if (payload.status === 'CANCELLED' || payload.status === 'REJECTED') updateData.cancelledAt = new Date();
  if (payload.status === 'COMPLETED') updateData.completedAt = new Date();

  const updated = await prisma.booking.update({
    where: { id },
    data: updateData,
    include: { customer: true, slot: true },
  });

  // Release any hold when cancelled/rejected/completed
  if (['CANCELLED', 'REJECTED', 'COMPLETED', 'CONFIRMED'].includes(payload.status)) {
    await prisma.slotReservation.updateMany({
      where: { bookingId: id },
      data: { isReleased: true },
    });
  }

  await logAdminActivity({
    adminId: req.admin.id,
    action: `BOOKING_${payload.status}`,
    entityType: 'Booking',
    entityId: id,
    details: { previousStatus: existing.status, newStatus: payload.status, remarks: payload.adminRemarks || '' },
    req,
  });

  if (payload.notifyCustomer) {
    await sendBookingEmails(id);
  }

  res.json({
    success: true,
    message: `Booking status updated to ${payload.status}.`,
    data: { ...updated, bookingDate: formatDateOnly(updated.bookingDate), totalAmount: Number(updated.totalAmount) },
  });
});

const updateBookingCustomerDetails = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { fullName, email, phone, adminRemarks } = req.body;
  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');

  if (fullName || email || phone) {
    await prisma.customer.update({
      where: { id: booking.customerId },
      data: {
        ...(fullName ? { fullName: String(fullName).trim() } : {}),
        ...(email ? { email: String(email).trim().toLowerCase() } : {}),
        ...(phone ? { phone: String(phone).trim() } : {}),
      },
    });
  }
  if (adminRemarks !== undefined) {
    await prisma.booking.update({ where: { id }, data: { adminRemarks: String(adminRemarks) } });
  }

  await logAdminActivity({
    adminId: req.admin.id,
    action: 'BOOKING_DETAILS_UPDATED',
    entityType: 'Booking',
    entityId: id,
    req,
  });

  res.json({ success: true, message: 'Booking details updated.' });
});

const resendBookingEmail = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND');

  const result = await sendBookingEmails(id);
  await logAdminActivity({
    adminId: req.admin.id,
    action: 'BOOKING_EMAIL_RESENT',
    entityType: 'Booking',
    entityId: id,
    details: result,
    req,
  });

  res.json({
    success: true,
    message: isSmtpConfigured()
      ? 'Notification emails sent.'
      : 'SMTP is not configured; email delivery attempt has been logged.',
    data: result,
  });
});

// ============================================================================
// AVAILABILITY & OPENING/CLOSING SLOTS (MANDATORY FEATURE)
// ============================================================================
const getAdminAvailabilityCalendar = asyncHandler(async (req, res) => {
  const startDateStr = req.query.start || getTodayIST();
  const endDateStr = req.query.end || addDays(startDateStr, 45);
  const days = await getAvailabilityCalendar({ startDateStr, endDateStr, guests: 1 });
  res.json({ success: true, data: { start: startDateStr, end: endDateStr, days } });
});

const getAdminAvailabilityDate = asyncHandler(async (req, res) => {
  const dateStr = req.query.date || getTodayIST();
  const data = await getAvailabilityForDate({ dateStr, adults: 1, children: 0, includeClosed: true });
  res.json({ success: true, data });
});

const bulkUpdateAvailability = asyncHandler(async (req, res) => {
  const payload = bulkAvailabilitySchema.parse(req.body);
  const targetSlots =
    payload.slotIds && payload.slotIds.length > 0
      ? await prisma.bookingSlot.findMany({ where: { id: { in: payload.slotIds } } })
      : await prisma.bookingSlot.findMany({ where: { isActive: true } });

  if (targetSlots.length === 0) {
    throw new AppError('No active booking slots found.', 400, 'NO_SLOTS');
  }

  // Warn before closing/blocking slots that already have confirmed bookings
  if (['CLOSED', 'MAINTENANCE'].includes(payload.status) && !payload.confirmWithExistingBookings) {
    const dateObjs = payload.dates.map(parseDateOnly).filter(Boolean);
    const conflicts = await prisma.booking.findMany({
      where: {
        bookingDate: { in: dateObjs },
        slotId: { in: targetSlots.map((s) => s.id) },
        status: { in: ['CONFIRMED', 'PENDING_CONFIRMATION'] },
      },
      include: { slot: { select: { name: true } }, customer: { select: { fullName: true } } },
    });

    if (conflicts.length > 0) {
      return res.status(409).json({
        success: false,
        code: 'EXISTING_BOOKINGS_WARNING',
        message: `${conflicts.length} existing booking(s) exist on the selected date(s)/slot(s). Confirm to close anyway—existing bookings will NOT be deleted.`,
        conflicts: conflicts.map((c) => ({
          id: c.id,
          reference: c.reference,
          date: formatDateOnly(c.bookingDate),
          slotName: c.slot.name,
          customerName: c.customer.fullName,
          status: c.status,
        })),
      });
    }
  }

  let updatedCount = 0;
  await prisma.$transaction(async (tx) => {
    for (const dateStr of payload.dates) {
      const dateObj = parseDateOnly(dateStr);
      if (!dateObj) continue;
      for (const slot of targetSlots) {
        await tx.availability.upsert({
          where: { date_slotId: { date: dateObj, slotId: slot.id } },
          update: {
            status: payload.status,
            customMaxGuests: payload.customMaxGuests ?? undefined,
            customPrice: payload.customPrice ?? undefined,
            reason: payload.reason || '',
            isHoliday: payload.isHoliday,
            updatedByAdminId: req.admin.id,
          },
          create: {
            date: dateObj,
            slotId: slot.id,
            status: payload.status,
            customMaxGuests: payload.customMaxGuests ?? null,
            customPrice: payload.customPrice ?? null,
            reason: payload.reason || '',
            isHoliday: payload.isHoliday,
            updatedByAdminId: req.admin.id,
          },
        });
        updatedCount++;
      }
    }
  });

  await logAdminActivity({
    adminId: req.admin.id,
    action: `AVAILABILITY_SET_${payload.status}`,
    entityType: 'Availability',
    details: { dates: payload.dates, slotCount: targetSlots.length, updatedCount, reason: payload.reason },
    req,
  });

  res.json({
    success: true,
    message: `Updated ${updatedCount} date-slot availability record(s) to ${payload.status}.`,
    data: { updatedCount },
  });
});

// ============================================================================
// BOOKING SLOTS CRUD
// ============================================================================
const listSlots = asyncHandler(async (_req, res) => {
  const slots = await prisma.bookingSlot.findMany({ orderBy: [{ sortOrder: 'asc' }, { startTime: 'asc' }] });
  res.json({
    success: true,
    data: slots.map((s) => ({
      ...s,
      basePrice: Number(s.basePrice),
      extraAdultPrice: Number(s.extraAdultPrice),
      extraChildPrice: Number(s.extraChildPrice),
      weekendPrice: s.weekendPrice !== null ? Number(s.weekendPrice) : null,
      holidayPrice: s.holidayPrice !== null ? Number(s.holidayPrice) : null,
    })),
  });
});

const createSlot = asyncHandler(async (req, res) => {
  const data = slotSchema.parse(req.body);
  const slot = await prisma.bookingSlot.create({
    data: { ...data, code: data.code.toUpperCase() },
  });
  await logAdminActivity({ adminId: req.admin.id, action: 'SLOT_CREATED', entityType: 'BookingSlot', entityId: slot.id, req });
  res.status(201).json({ success: true, message: 'Booking slot created.', data: slot });
});

const updateSlot = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const data = slotSchema.partial().parse(req.body);
  const slot = await prisma.bookingSlot.update({
    where: { id },
    data: { ...data, ...(data.code ? { code: data.code.toUpperCase() } : {}) },
  });
  await logAdminActivity({ adminId: req.admin.id, action: 'SLOT_UPDATED', entityType: 'BookingSlot', entityId: id, req });
  res.json({ success: true, message: 'Booking slot updated.', data: slot });
});

const deleteSlot = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const count = await prisma.booking.count({ where: { slotId: id } });
  if (count > 0) {
    throw new AppError('Cannot delete a slot with existing bookings. Disable it instead.', 409, 'SLOT_IN_USE');
  }
  await prisma.bookingSlot.delete({ where: { id } });
  await logAdminActivity({ adminId: req.admin.id, action: 'SLOT_DELETED', entityType: 'BookingSlot', entityId: id, req });
  res.json({ success: true, message: 'Booking slot deleted.' });
});

// ============================================================================
// PRICING RULES CRUD
// ============================================================================
const listPricingRules = asyncHandler(async (_req, res) => {
  const rules = await prisma.pricingRule.findMany({
    orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
    include: { slot: { select: { name: true, code: true } } },
  });
  res.json({
    success: true,
    data: rules.map((r) => ({
      ...r,
      amount: Number(r.amount),
      startDate: formatDateOnly(r.startDate),
      endDate: formatDateOnly(r.endDate),
    })),
  });
});

const createPricingRule = asyncHandler(async (req, res) => {
  const d = pricingRuleSchema.parse(req.body);
  const rule = await prisma.pricingRule.create({
    data: {
      ...d,
      slotId: d.slotId || null,
      startDate: d.startDate ? parseDateOnly(d.startDate) : null,
      endDate: d.endDate ? parseDateOnly(d.endDate) : null,
    },
  });
  await logAdminActivity({ adminId: req.admin.id, action: 'PRICING_RULE_CREATED', entityType: 'PricingRule', entityId: rule.id, req });
  res.status(201).json({ success: true, message: 'Pricing rule created.', data: rule });
});

const updatePricingRule = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const d = pricingRuleSchema.partial().parse(req.body);
  const rule = await prisma.pricingRule.update({
    where: { id },
    data: {
      ...d,
      ...(d.startDate !== undefined ? { startDate: d.startDate ? parseDateOnly(d.startDate) : null } : {}),
      ...(d.endDate !== undefined ? { endDate: d.endDate ? parseDateOnly(d.endDate) : null } : {}),
    },
  });
  await logAdminActivity({ adminId: req.admin.id, action: 'PRICING_RULE_UPDATED', entityType: 'PricingRule', entityId: id, req });
  res.json({ success: true, message: 'Pricing rule updated.', data: rule });
});

const deletePricingRule = asyncHandler(async (req, res) => {
  const { id } = req.params;
  await prisma.pricingRule.delete({ where: { id } });
  await logAdminActivity({ adminId: req.admin.id, action: 'PRICING_RULE_DELETED', entityType: 'PricingRule', entityId: id, req });
  res.json({ success: true, message: 'Pricing rule deleted.' });
});

// ============================================================================
// CUSTOMERS & CSV EXPORT
// ============================================================================
const listCustomers = asyncHandler(async (req, res) => {
  const search = String(req.query.search || '').trim();
  const where = search
    ? {
        OR: [
          { fullName: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search, mode: 'insensitive' } },
        ],
      }
    : {};

  const customers = await prisma.customer.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      bookings: {
        select: { id: true, reference: true, bookingDate: true, status: true, paymentStatus: true, totalAmount: true },
        orderBy: { bookingDate: 'desc' },
      },
    },
  });

  res.json({
    success: true,
    data: customers.map((c) => ({
      ...c,
      bookingCount: c.bookings.length,
      totalSpent: c.bookings
        .filter((b) => b.paymentStatus === 'SUCCESSFUL')
        .reduce((s, b) => s + Number(b.totalAmount), 0),
      bookings: c.bookings.map((b) => ({
        ...b,
        bookingDate: formatDateOnly(b.bookingDate),
        totalAmount: Number(b.totalAmount),
      })),
    })),
  });
});

const exportCustomersCsv = asyncHandler(async (_req, res) => {
  const customers = await prisma.customer.findMany({
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { bookings: true } } },
  });

  const csv = buildCsv(
    [
      { key: 'fullName', label: 'Full Name' },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone' },
      { key: 'bookingsCount', label: 'Total Bookings' },
      { key: 'createdAt', label: 'Joined Date' },
    ],
    customers.map((c) => ({
      fullName: c.fullName,
      email: c.email,
      phone: c.phone,
      bookingsCount: c._count.bookings,
      createdAt: formatDateOnly(c.createdAt),
    }))
  );

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="koorakottai-customers.csv"');
  res.send(csv);
});

const exportBookingsCsv = asyncHandler(async (_req, res) => {
  const bookings = await prisma.booking.findMany({
    orderBy: { bookingDate: 'desc' },
    include: { customer: true, slot: true },
  });

  const csv = buildCsv(
    [
      { key: 'reference', label: 'Reference' },
      { key: 'bookingDate', label: 'Date' },
      { key: 'slotName', label: 'Slot' },
      { key: 'customerName', label: 'Customer Name' },
      { key: 'customerPhone', label: 'Phone' },
      { key: 'customerEmail', label: 'Email' },
      { key: 'totalGuests', label: 'Guests' },
      { key: 'totalAmount', label: 'Total Amount (INR)' },
      { key: 'paymentStatus', label: 'Payment Status' },
      { key: 'status', label: 'Booking Status' },
    ],
    bookings.map((b) => ({
      reference: b.reference,
      bookingDate: formatDateOnly(b.bookingDate),
      slotName: b.slot.name,
      customerName: b.customer.fullName,
      customerPhone: b.customer.phone,
      customerEmail: b.customer.email,
      totalGuests: b.totalGuests,
      totalAmount: Number(b.totalAmount),
      paymentStatus: b.paymentStatus,
      status: b.status,
    }))
  );

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="koorakottai-bookings.csv"');
  res.send(csv);
});

// ============================================================================
// PAYMENTS & EXPORT
// ============================================================================
const listPayments = asyncHandler(async (req, res) => {
  const status = req.query.status;
  const where = status && status !== 'ALL' ? { status } : {};

  const payments = await prisma.payment.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      booking: {
        select: {
          reference: true,
          bookingDate: true,
          customer: { select: { fullName: true, email: true, phone: true } },
          slot: { select: { name: true } },
        },
      },
    },
  });

  res.json({
    success: true,
    data: {
      paymentMode: getPaymentMode(),
      payments: payments.map((p) => ({
        ...p,
        amount: Number(p.amount),
        booking: p.booking
          ? { ...p.booking, bookingDate: formatDateOnly(p.booking.bookingDate) }
          : null,
      })),
    },
  });
});

const exportPaymentsCsv = asyncHandler(async (_req, res) => {
  const payments = await prisma.payment.findMany({
    orderBy: { createdAt: 'desc' },
    include: { booking: { include: { customer: true } } },
  });

  const csv = buildCsv(
    [
      { key: 'paymentReference', label: 'Payment Ref' },
      { key: 'bookingReference', label: 'Booking Ref' },
      { key: 'customer', label: 'Customer' },
      { key: 'mode', label: 'Mode' },
      { key: 'method', label: 'Method' },
      { key: 'amount', label: 'Amount (INR)' },
      { key: 'status', label: 'Status' },
      { key: 'createdAt', label: 'Created Date' },
    ],
    payments.map((p) => ({
      paymentReference: p.paymentReference,
      bookingReference: p.booking?.reference || '',
      customer: p.booking?.customer?.fullName || '',
      mode: p.mode,
      method: p.paymentMethod,
      amount: Number(p.amount),
      status: p.status,
      createdAt: formatDateOnly(p.createdAt),
    }))
  );

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="koorakottai-payments.csv"');
  res.send(csv);
});

// ============================================================================
// GALLERY CRUD
// ============================================================================
const listGallery = asyncHandler(async (_req, res) => {
  const items = await prisma.resortGallery.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] });
  res.json({ success: true, data: items });
});

const createGalleryItem = asyncHandler(async (req, res) => {
  const { title, caption = '', category = 'Resort', isHero = false, isFeatured = true, sortOrder = 0 } = req.body;
  let imageUrl = req.body.imageUrl || '';

  if (req.file) {
    imageUrl = `/uploads/${req.file.filename}`;
  }
  if (!imageUrl) {
    throw new AppError('Please upload an image file or provide an image URL.', 400, 'IMAGE_REQUIRED');
  }

  const item = await prisma.resortGallery.create({
    data: {
      title: String(title || 'Resort Photo').trim(),
      caption: String(caption || ''),
      category: String(category || 'Resort'),
      imageUrl,
      isHero: isHero === true || isHero === 'true',
      isFeatured: isFeatured !== false && isFeatured !== 'false',
      sortOrder: Number(sortOrder) || 0,
    },
  });

  await logAdminActivity({ adminId: req.admin.id, action: 'GALLERY_ADDED', entityType: 'ResortGallery', entityId: item.id, req });
  res.status(201).json({ success: true, message: 'Photo added to gallery.', data: item });
});

const updateGalleryItem = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { title, caption, category, isHero, isFeatured, sortOrder } = req.body;
  const data = {};
  if (title !== undefined) data.title = String(title).trim();
  if (caption !== undefined) data.caption = String(caption);
  if (category !== undefined) data.category = String(category);
  if (isHero !== undefined) data.isHero = isHero === true || isHero === 'true';
  if (isFeatured !== undefined) data.isFeatured = isFeatured === true || isFeatured === 'true';
  if (sortOrder !== undefined) data.sortOrder = Number(sortOrder) || 0;
  if (req.file) data.imageUrl = `/uploads/${req.file.filename}`;

  const item = await prisma.resortGallery.update({ where: { id }, data });
  res.json({ success: true, message: 'Gallery photo updated.', data: item });
});

const deleteGalleryItem = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const item = await prisma.resortGallery.delete({ where: { id } });
  // Remove local uploaded file safely if inside uploads/
  if (item.imageUrl && item.imageUrl.startsWith('/uploads/')) {
    const filePath = path.join(config.uploadDir, path.basename(item.imageUrl));
    if (fs.existsSync(filePath)) {
      fs.unlink(filePath, () => {});
    }
  }
  await logAdminActivity({ adminId: req.admin.id, action: 'GALLERY_DELETED', entityType: 'ResortGallery', entityId: id, req });
  res.json({ success: true, message: 'Gallery photo removed.' });
});

// ============================================================================
// FACILITIES CRUD
// ============================================================================
const listFacilities = asyncHandler(async (_req, res) => {
  const items = await prisma.facility.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] });
  res.json({ success: true, data: items });
});

const createFacility = asyncHandler(async (req, res) => {
  const data = facilitySchema.parse(req.body);
  const item = await prisma.facility.create({ data });
  res.status(201).json({ success: true, message: 'Facility added.', data: item });
});

const updateFacility = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const data = facilitySchema.partial().parse(req.body);
  const item = await prisma.facility.update({ where: { id }, data });
  res.json({ success: true, message: 'Facility updated.', data: item });
});

const deleteFacility = asyncHandler(async (req, res) => {
  const { id } = req.params;
  await prisma.facility.delete({ where: { id } });
  res.json({ success: true, message: 'Facility removed.' });
});

// ============================================================================
// RESORT SETTINGS & CONTENT MANAGEMENT
// ============================================================================
const getSettings = asyncHandler(async (_req, res) => {
  const settings = await prisma.resortSettings.findFirst();
  res.json({
    success: true,
    data: settings
      ? {
          ...settings,
          advancePaymentValue: Number(settings.advancePaymentValue),
          taxPercentage: Number(settings.taxPercentage),
          cleaningOrServiceFee: Number(settings.cleaningOrServiceFee),
          smtpConfigured: isSmtpConfigured(),
          paymentMode: getPaymentMode(),
        }
      : null,
  });
});

const updateSettings = asyncHandler(async (req, res) => {
  const existing = await prisma.resortSettings.findFirst();
  if (!existing) throw new AppError('Resort settings not initialized.', 404, 'SETTINGS_MISSING');

  const allowedFields = [
    'resortName',
    'tagline',
    'heroSubtitle',
    'aboutTitle',
    'aboutDescription',
    'architectureNotes',
    'experienceNotes',
    'timezone',
    'contactPhone',
    'contactEmail',
    'ownerNotificationEmail',
    'whatsappNumber',
    'address',
    'googleMapsUrl',
    'googleMapsEmbedUrl',
    'instagramUrl',
    'facebookUrl',
    'youtubeUrl',
    'enableTimeSlotBooking',
    'enableFullDayBooking',
    'enableOvernightBooking',
    'defaultBookingModel',
    'openingTime',
    'closingTime',
    'weeklyOpenDays',
    'maxAdvanceBookingDays',
    'slotHoldMinutes',
    'isDemoPricing',
    'advancePaymentType',
    'advancePaymentValue',
    'taxPercentage',
    'cleaningOrServiceFee',
    'termsAndConditions',
    'privacyPolicy',
    'cancellationPolicy',
    'bookingRules',
  ];

  const data = {};
  for (const key of allowedFields) {
    if (req.body[key] !== undefined) data[key] = req.body[key];
  }

  const updated = await prisma.resortSettings.update({
    where: { id: existing.id },
    data,
  });

  await logAdminActivity({
    adminId: req.admin.id,
    action: 'SETTINGS_UPDATED',
    entityType: 'ResortSettings',
    entityId: updated.id,
    details: { keys: Object.keys(data) },
    req,
  });

  res.json({
    success: true,
    message: 'Resort settings saved successfully.',
    data: {
      ...updated,
      advancePaymentValue: Number(updated.advancePaymentValue),
      taxPercentage: Number(updated.taxPercentage),
      cleaningOrServiceFee: Number(updated.cleaningOrServiceFee),
    },
  });
});

// ============================================================================
// EMAIL LOGS & ACTIVITY LOGS / REPORTS
// ============================================================================
const getReportsSummary = asyncHandler(async (_req, res) => {
  const [emails, logs, bookingsByStatus, paymentsByStatus] = await Promise.all([
    prisma.emailNotification.findMany({ take: 50, orderBy: { createdAt: 'desc' } }),
    prisma.adminActivityLog.findMany({
      take: 50,
      orderBy: { createdAt: 'desc' },
      include: { admin: { select: { name: true, email: true } } },
    }),
    prisma.booking.groupBy({ by: ['status'], _count: { id: true } }),
    prisma.payment.groupBy({ by: ['status'], _count: { id: true }, _sum: { amount: true } }),
  ]);

  res.json({
    success: true,
    data: {
      smtpConfigured: isSmtpConfigured(),
      paymentMode: getPaymentMode(),
      bookingsByStatus: bookingsByStatus.map((r) => ({ status: r.status, count: r._count.id })),
      paymentsByStatus: paymentsByStatus.map((r) => ({
        status: r.status,
        count: r._count.id,
        total: toNumber(r._sum.amount, 0),
      })),
      emails,
      activityLogs: logs,
    },
  });
});

module.exports = {
  getDashboardStats,
  listBookings,
  getBookingDetail,
  updateBookingStatus,
  updateBookingCustomerDetails,
  resendBookingEmail,
  getAdminAvailabilityCalendar,
  getAdminAvailabilityDate,
  bulkUpdateAvailability,
  listSlots,
  createSlot,
  updateSlot,
  deleteSlot,
  listPricingRules,
  createPricingRule,
  updatePricingRule,
  deletePricingRule,
  listCustomers,
  exportCustomersCsv,
  exportBookingsCsv,
  listPayments,
  exportPaymentsCsv,
  listGallery,
  createGalleryItem,
  updateGalleryItem,
  deleteGalleryItem,
  listFacilities,
  createFacility,
  updateFacility,
  deleteFacility,
  getSettings,
  updateSettings,
  getReportsSummary,
};
