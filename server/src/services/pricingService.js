const prisma = require('../config/prisma');
const {
  parseDateOnly,
  getDayOfWeekFromDateOnly,
  isWeekend,
  toNumber,
  roundMoney,
} = require('../utils/helpers');

/**
 * Calculate authoritative server-side booking price breakdown.
 */
async function calculateBookingPrice({
  slot,
  dateStr,
  adults,
  children = 0,
  availabilityOverride = null,
  settings = null,
  pricingRules = null,
}) {
  const resortSettings = settings || (await prisma.resortSettings.findFirst());
  const dateObj = parseDateOnly(dateStr);
  const dow = getDayOfWeekFromDateOnly(dateStr);
  const weekend = isWeekend(dateStr);
  const isHoliday = Boolean(availabilityOverride?.isHoliday);

  const rules =
    pricingRules ||
    (await prisma.pricingRule.findMany({
      where: { isActive: true },
      orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
    }));

  // Determine base amount priority:
  // 1. Custom date/slot override price
  // 2. Holiday price (if holiday)
  // 3. Weekend price (if Sat/Sun)
  // 4. Slot base price
  let baseAmount = toNumber(slot.basePrice, 0);
  let rateLabel = 'Standard Rate';

  if (availabilityOverride?.customPrice !== null && availabilityOverride?.customPrice !== undefined) {
    baseAmount = toNumber(availabilityOverride.customPrice);
    rateLabel = isHoliday ? 'Holiday Special Rate' : 'Custom Date Rate';
  } else if (isHoliday && slot.holidayPrice !== null && slot.holidayPrice !== undefined) {
    baseAmount = toNumber(slot.holidayPrice);
    rateLabel = 'Holiday Rate';
  } else if (weekend && slot.weekendPrice !== null && slot.weekendPrice !== undefined) {
    baseAmount = toNumber(slot.weekendPrice);
    rateLabel = 'Weekend Rate';
  }

  // Filter matching rules for this slot & date
  const applicableRules = rules.filter((r) => {
    if (r.slotId && r.slotId !== slot.id) return false;
    if (r.startDate && dateObj < new Date(r.startDate)) return false;
    if (r.endDate && dateObj > new Date(r.endDate)) return false;
    if (r.daysOfWeek && r.daysOfWeek.length > 0 && !r.daysOfWeek.includes(dow)) return false;
    return true;
  });

  // Apply base rate adjustment rules (WEEKEND, WEEKDAY, HOLIDAY, SPECIAL_EVENT, STANDARD)
  const appliedRules = [];
  for (const r of applicableRules) {
    if (['STANDARD', 'WEEKDAY', 'WEEKEND', 'HOLIDAY', 'SPECIAL_EVENT'].includes(r.ruleType)) {
      // If custom date override was explicitly set, skip automatic percentage surcharges
      if (availabilityOverride?.customPrice !== null && availabilityOverride?.customPrice !== undefined) {
        continue;
      }
      if (r.isPercentage) {
        const delta = roundMoney((baseAmount * toNumber(r.amount)) / 100);
        baseAmount = roundMoney(baseAmount + delta);
        appliedRules.push({ name: r.name, type: r.ruleType, amount: delta, note: `${toNumber(r.amount)}%` });
      } else {
        baseAmount = roundMoney(toNumber(r.amount));
        rateLabel = r.name;
        appliedRules.push({ name: r.name, type: r.ruleType, amount: baseAmount, note: 'Fixed override' });
      }
    }
  }

  // Guest-based charges (extra adults / children beyond includedGuests)
  const totalGuests = adults + children;
  const includedGuests = slot.includedGuests ?? 4;
  let extraAdults = 0;
  let extraChildren = 0;

  if (totalGuests > includedGuests) {
    // Prioritize adults occupying included capacity first (fairer to customer)
    const remainingIncludedAfterAdults = Math.max(0, includedGuests - adults);
    extraAdults = Math.max(0, adults - includedGuests);
    extraChildren = Math.max(0, children - remainingIncludedAfterAdults);
  }

  const extraAdultCharge = roundMoney(extraAdults * toNumber(slot.extraAdultPrice, 0));
  const extraChildCharge = roundMoney(extraChildren * toNumber(slot.extraChildPrice, 0));
  const guestChargeAmount = roundMoney(extraAdultCharge + extraChildCharge);

  // Additional charges from settings & EXTRA_CHARGE rules
  let additionalCharges = roundMoney(toNumber(resortSettings?.cleaningOrServiceFee, 0));
  const feeBreakdown = [];
  if (additionalCharges > 0) {
    feeBreakdown.push({ label: 'Service / Preparation Fee', amount: additionalCharges });
  }

  const subtotalBeforeExtras = roundMoney(baseAmount + guestChargeAmount);
  for (const r of applicableRules) {
    if (r.ruleType === 'EXTRA_CHARGE') {
      const amt = r.isPercentage
        ? roundMoney((subtotalBeforeExtras * toNumber(r.amount)) / 100)
        : roundMoney(toNumber(r.amount));
      additionalCharges = roundMoney(additionalCharges + amt);
      feeBreakdown.push({ label: r.name, amount: amt });
      appliedRules.push({ name: r.name, type: r.ruleType, amount: amt, note: r.isPercentage ? `${toNumber(r.amount)}%` : 'Fixed' });
    }
  }

  // Discounts
  const subtotalBeforeDiscount = roundMoney(baseAmount + guestChargeAmount + additionalCharges);
  let discountAmount = 0;
  for (const r of applicableRules) {
    if (r.ruleType === 'DISCOUNT') {
      const disc = r.isPercentage
        ? roundMoney((subtotalBeforeDiscount * toNumber(r.amount)) / 100)
        : roundMoney(toNumber(r.amount));
      discountAmount = roundMoney(discountAmount + disc);
      appliedRules.push({ name: r.name, type: r.ruleType, amount: -disc, note: r.isPercentage ? `${toNumber(r.amount)}% off` : 'Fixed off' });
    }
  }
  discountAmount = Math.min(discountAmount, subtotalBeforeDiscount);

  const taxableAmount = roundMoney(Math.max(0, subtotalBeforeDiscount - discountAmount));
  const taxPercentage = toNumber(resortSettings?.taxPercentage, 0);
  const taxAmount = roundMoney((taxableAmount * taxPercentage) / 100);
  const totalAmount = roundMoney(taxableAmount + taxAmount);

  // Advance payment
  const advType = resortSettings?.advancePaymentType || 'PERCENTAGE';
  const advVal = toNumber(resortSettings?.advancePaymentValue, 30);
  let advanceAmount =
    advType === 'FIXED' ? roundMoney(advVal) : roundMoney((totalAmount * advVal) / 100);
  advanceAmount = Math.min(Math.max(0, advanceAmount), totalAmount);
  const remainingAmount = roundMoney(totalAmount - advanceAmount);

  return {
    currency: resortSettings?.currency || 'INR',
    isDemoPricing: resortSettings?.isDemoPricing ?? true,
    rateLabel,
    isWeekend: weekend,
    isHoliday,
    includedGuests,
    extraAdults,
    extraChildren,
    extraAdultCharge,
    extraChildCharge,
    baseAmount: roundMoney(baseAmount),
    guestChargeAmount,
    additionalCharges,
    feeBreakdown,
    discountAmount,
    taxPercentage,
    taxAmount,
    totalAmount,
    advancePaymentType: advType,
    advancePaymentValue: advVal,
    advanceAmount,
    remainingAmount,
    appliedRules,
  };
}

module.exports = { calculateBookingPrice };
