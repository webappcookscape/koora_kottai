const prisma = require('../config/prisma');
const {
  parseDateOnly,
  formatDateOnly,
  getDayOfWeekFromDateOnly,
  enumerateDates,
  getTodayIST,
} = require('../utils/helpers');
const { calculateBookingPrice } = require('./pricingService');

const BLOCKING_BOOKING_STATUSES = ['CONFIRMED', 'PENDING_CONFIRMATION', 'PENDING_PAYMENT', 'COMPLETED'];

/**
 * Automatically release expired temporary reservations and mark abandoned
 * PENDING_PAYMENT bookings as EXPIRED so capacity is freed up.
 */
async function releaseExpiredHolds(tx = prisma) {
  const now = new Date();

  const expiredReservations = await tx.slotReservation.findMany({
    where: {
      isReleased: false,
      expiresAt: { lt: now },
    },
    select: { id: true, bookingId: true },
  });

  if (expiredReservations.length === 0) return 0;

  const reservationIds = expiredReservations.map((r) => r.id);
  const bookingIds = expiredReservations.map((r) => r.bookingId).filter(Boolean);

  await tx.slotReservation.updateMany({
    where: { id: { in: reservationIds } },
    data: { isReleased: true },
  });

  if (bookingIds.length > 0) {
    await tx.booking.updateMany({
      where: {
        id: { in: bookingIds },
        status: 'PENDING_PAYMENT',
        paymentStatus: 'PENDING',
      },
      data: {
        status: 'EXPIRED',
        cancellationReason: 'Temporary hold expired before payment completion.',
      },
    });
  }

  return expiredReservations.length;
}

/**
 * Compute whether a booking model is enabled in resort settings.
 */
function isModelEnabled(settings, bookingModel) {
  if (!settings) return true;
  if (bookingModel === 'TIME_SLOT') return settings.enableTimeSlotBooking;
  if (bookingModel === 'FULL_DAY') return settings.enableFullDayBooking;
  if (bookingModel === 'OVERNIGHT') return settings.enableOvernightBooking;
  return true;
}

/**
 * Get slot availability and pricing for a single date (public & admin).
 */
async function getAvailabilityForDate({ dateStr, adults = 2, children = 0, includeClosed = false }) {
  await releaseExpiredHolds();

  const dateObj = parseDateOnly(dateStr);
  if (!dateObj) {
    throw new Error('Invalid date format. Use YYYY-MM-DD.');
  }

  const dow = getDayOfWeekFromDateOnly(dateStr);
  const today = getTodayIST();
  const isPastDate = dateStr < today;

  const [settings, slots, overrides, bookings, activeHolds, pricingRules] = await Promise.all([
    prisma.resortSettings.findFirst(),
    prisma.bookingSlot.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { startTime: 'asc' }],
    }),
    prisma.availability.findMany({ where: { date: dateObj } }),
    prisma.booking.findMany({
      where: {
        bookingDate: dateObj,
        status: { in: BLOCKING_BOOKING_STATUSES },
      },
      select: { id: true, slotId: true, totalGuests: true, status: true, holdExpiresAt: true },
    }),
    prisma.slotReservation.findMany({
      where: {
        date: dateObj,
        isReleased: false,
        expiresAt: { gt: new Date() },
      },
      select: { id: true, slotId: true, bookingId: true, guests: true },
    }),
    prisma.pricingRule.findMany({
      where: { isActive: true },
      orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
    }),
  ]);

  const overrideBySlot = new Map(overrides.map((o) => [o.slotId, o]));
  const totalRequestedGuests = Math.max(1, Number(adults) + Number(children));
  const results = [];

  for (const slot of slots) {
    if (!isModelEnabled(settings, slot.bookingModel)) {
      if (!includeClosed) continue;
    }

    const override = overrideBySlot.get(slot.id) || null;
    const weeklyOpen =
      (!settings?.weeklyOpenDays?.length || settings.weeklyOpenDays.includes(dow)) &&
      (!slot.activeDays?.length || slot.activeDays.includes(dow));

    const maxGuests = override?.customMaxGuests ?? slot.maxGuests;

    // Count confirmed/pending-confirmation guests (excluding expired PENDING_PAYMENT)
    const now = new Date();
    const slotBookings = bookings.filter((b) => {
      if (b.slotId !== slot.id) return false;
      if (b.status === 'PENDING_PAYMENT' && b.holdExpiresAt && new Date(b.holdExpiresAt) < now) {
        return false;
      }
      return true;
    });

    const bookedGuests = slotBookings
      .filter((b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED' || b.status === 'PENDING_CONFIRMATION')
      .reduce((sum, b) => sum + b.totalGuests, 0);

    const reservedGuests = activeHolds
      .filter((h) => h.slotId === slot.id)
      .reduce((sum, h) => sum + h.guests, 0);

    // Avoid double-counting a booking that already has an active hold
    const holdBookingIds = new Set(activeHolds.filter((h) => h.slotId === slot.id).map((h) => h.bookingId).filter(Boolean));
    const pendingWithoutHoldGuests = slotBookings
      .filter((b) => b.status === 'PENDING_PAYMENT' && !holdBookingIds.has(b.id))
      .reduce((sum, b) => sum + b.totalGuests, 0);

    // Exclusive single-property strategy: 1 active booking or hold reserves the entire slot
    const hasConfirmedOrPending = slotBookings.some(
      (b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED' || b.status === 'PENDING_CONFIRMATION'
    );
    const hasActiveHold = activeHolds.some((h) => h.slotId === slot.id);
    const hasPendingWithoutHold = slotBookings.some(
      (b) => b.status === 'PENDING_PAYMENT' && !holdBookingIds.has(b.id)
    );

    const occupiedGuests = bookedGuests + reservedGuests + pendingWithoutHoldGuests;
    const isExclusivelyTaken = hasConfirmedOrPending || hasActiveHold || hasPendingWithoutHold;
    const remainingCapacity = isExclusivelyTaken ? 0 : Math.max(0, maxGuests - occupiedGuests);

    let status = 'AVAILABLE';
    let unavailableReason = '';

    if (isPastDate) {
      status = 'CLOSED';
      unavailableReason = 'Past date';
    } else if (!isModelEnabled(settings, slot.bookingModel)) {
      status = 'CLOSED';
      unavailableReason = 'Booking model disabled';
    } else if (override?.status === 'CLOSED') {
      status = 'CLOSED';
      unavailableReason = override.reason || 'Closed by stay owner';
    } else if (override?.status === 'MAINTENANCE') {
      status = 'MAINTENANCE';
      unavailableReason = override.reason || 'Scheduled maintenance';
    } else if (!weeklyOpen && override?.status !== 'AVAILABLE') {
      status = 'CLOSED';
      unavailableReason =
        slot.code === 'OVERNIGHT_WEEKEND'
          ? 'Available on Weekends only (Sat–Sun)'
          : slot.code === 'OVERNIGHT_WEEKDAY'
            ? 'Available on Weekdays only (Mon–Fri)'
            : 'Closed on this day of week';
    } else if (override?.status === 'BOOKED' || hasConfirmedOrPending) {
      status = 'BOOKED';
      unavailableReason = 'Already booked exclusively for this date';
    } else if (hasActiveHold || hasPendingWithoutHold) {
      status = 'TEMPORARILY_RESERVED';
      unavailableReason = 'Temporarily held by another guest checkout';
    } else if (remainingCapacity < totalRequestedGuests) {
      status = 'BOOKED';
      unavailableReason = `Max ${maxGuests} guests allowed for this package`;
    }

    const pricing = await calculateBookingPrice({
      slot,
      dateStr,
      adults: Math.max(1, Number(adults)),
      children: Math.max(0, Number(children)),
      availabilityOverride: override,
      settings,
      pricingRules,
    });

    results.push({
      slotId: slot.id,
      code: slot.code,
      name: slot.name,
      description: slot.description,
      bookingModel: slot.bookingModel,
      startTime: slot.startTime,
      endTime: slot.endTime,
      durationMinutes: slot.durationMinutes,
      maxGuests,
      includedGuests: slot.includedGuests,
      bookedGuests,
      reservedGuests,
      occupiedGuests,
      remainingCapacity,
      status,
      isBookable: status === 'AVAILABLE' && remainingCapacity >= totalRequestedGuests,
      unavailableReason,
      isHoliday: Boolean(override?.isHoliday),
      overrideReason: override?.reason || '',
      hasConfirmedBookings: slotBookings.some((b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED'),
      confirmedBookingsCount: slotBookings.filter((b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED').length,
      pricing,
    });
  }

  return {
    date: dateStr,
    timezone: settings?.timezone || 'Asia/Kolkata',
    isDemoPricing: settings?.isDemoPricing ?? true,
    adults: Math.max(1, Number(adults)),
    children: Math.max(0, Number(children)),
    totalGuests: totalRequestedGuests,
    slots: includeClosed ? results : results,
  };
}

/**
 * Get calendar summary across a date range (used by customer calendar & admin availability manager).
 */
async function getAvailabilityCalendar({ startDateStr, endDateStr, guests = 2 }) {
  await releaseExpiredHolds();

  const dates = enumerateDates(startDateStr, endDateStr);
  if (dates.length === 0) return [];

  const startObj = parseDateOnly(dates[0]);
  const endObj = parseDateOnly(dates[dates.length - 1]);
  const today = getTodayIST();

  const [settings, slots, overrides, bookings, activeHolds] = await Promise.all([
    prisma.resortSettings.findFirst(),
    prisma.bookingSlot.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' } }),
    prisma.availability.findMany({ where: { date: { gte: startObj, lte: endObj } } }),
    prisma.booking.findMany({
      where: {
        bookingDate: { gte: startObj, lte: endObj },
        status: { in: BLOCKING_BOOKING_STATUSES },
      },
      select: { bookingDate: true, slotId: true, totalGuests: true, status: true, holdExpiresAt: true },
    }),
    prisma.slotReservation.findMany({
      where: {
        date: { gte: startObj, lte: endObj },
        isReleased: false,
        expiresAt: { gt: new Date() },
      },
      select: { date: true, slotId: true, guests: true, bookingId: true },
    }),
  ]);

  const overrideMap = new Map();
  for (const o of overrides) {
    overrideMap.set(`${formatDateOnly(o.date)}_${o.slotId}`, o);
  }

  const now = new Date();
  const enabledSlots = slots.filter((s) => isModelEnabled(settings, s.bookingModel));

  return dates.map((d) => {
    const dow = getDayOfWeekFromDateOnly(d);
    const isPast = d < today;

    let availableCount = 0;
    let bookedCount = 0;
    let closedCount = 0;
    let maintenanceCount = 0;
    let reservedCount = 0;
    let isHoliday = false;
    let confirmedBookingsCount = 0;

    const slotSummaries = enabledSlots.map((slot) => {
      const ov = overrideMap.get(`${d}_${slot.id}`);
      if (ov?.isHoliday) isHoliday = true;

      const weeklyOpen =
        (!settings?.weeklyOpenDays?.length || settings.weeklyOpenDays.includes(dow)) &&
        (!slot.activeDays?.length || slot.activeDays.includes(dow));

      const maxG = ov?.customMaxGuests ?? slot.maxGuests;

      const dayBookings = bookings.filter(
        (b) =>
          formatDateOnly(b.bookingDate) === d &&
          b.slotId === slot.id &&
          !(b.status === 'PENDING_PAYMENT' && b.holdExpiresAt && new Date(b.holdExpiresAt) < now)
      );
      const dayHolds = activeHolds.filter((h) => formatDateOnly(h.date) === d && h.slotId === slot.id);

      const confirmed = dayBookings.filter((b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED');
      confirmedBookingsCount += confirmed.length;

      const bookedGuests = dayBookings
        .filter((b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED' || b.status === 'PENDING_CONFIRMATION')
        .reduce((sum, b) => sum + b.totalGuests, 0);
      const holdGuests = dayHolds.reduce((sum, h) => sum + h.guests, 0);
      const hasConfirmed = dayBookings.some(
        (b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED' || b.status === 'PENDING_CONFIRMATION'
      );
      const hasHold = dayHolds.length > 0;
      const rem = hasConfirmed || hasHold ? 0 : Math.max(0, maxG - bookedGuests - holdGuests);

      let status = 'AVAILABLE';
      if (isPast) {
        status = 'CLOSED';
        closedCount++;
      } else if (ov?.status === 'CLOSED') {
        status = 'CLOSED';
        closedCount++;
      } else if (ov?.status === 'MAINTENANCE') {
        status = 'MAINTENANCE';
        maintenanceCount++;
      } else if (!weeklyOpen && ov?.status !== 'AVAILABLE') {
        status = 'CLOSED';
        closedCount++;
      } else if (hasConfirmed) {
        status = 'BOOKED';
        bookedCount++;
      } else if (hasHold) {
        status = 'TEMPORARILY_RESERVED';
        reservedCount++;
      } else if (rem < guests) {
        status = 'BOOKED';
        bookedCount++;
      } else {
        availableCount++;
      }

      return {
        slotId: slot.id,
        name: slot.name,
        code: slot.code,
        status,
        maxGuests: maxG,
        occupiedGuests: bookedGuests + holdGuests,
        remainingCapacity: rem,
        isHoliday: Boolean(ov?.isHoliday),
        customPrice: ov?.customPrice !== null && ov?.customPrice !== undefined ? Number(ov.customPrice) : null,
        reason: ov?.reason || '',
        confirmedCount: confirmed.length,
      };
    });

    let overallStatus = 'CLOSED';
    if (isPast) {
      overallStatus = 'CLOSED';
    } else if (availableCount > 0) {
      overallStatus = 'AVAILABLE';
    } else if (reservedCount > 0) {
      overallStatus = 'TEMPORARILY_RESERVED';
    } else if (bookedCount > 0) {
      overallStatus = 'BOOKED';
    } else if (maintenanceCount > 0) {
      overallStatus = 'MAINTENANCE';
    }

    return {
      date: d,
      overallStatus,
      isHoliday,
      isPast,
      availableCount,
      bookedCount,
      closedCount,
      maintenanceCount,
      reservedCount,
      confirmedBookingsCount,
      slots: slotSummaries,
    };
  });
}

module.exports = {
  BLOCKING_BOOKING_STATUSES,
  releaseExpiredHolds,
  isModelEnabled,
  getAvailabilityForDate,
  getAvailabilityCalendar,
};
