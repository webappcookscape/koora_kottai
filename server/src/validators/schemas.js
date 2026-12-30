const { z } = require('zod');

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^\d{2}:\d{2}$/;

const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(6, 'Password is required'),
});

const forgotPasswordSchema = z.object({
  email: z.string().email('Valid email is required'),
});

const otpRequestSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120).optional(),
  email: z.string().trim().email('Valid email address is required').optional(),
  phone: z.string().trim().min(8, 'Valid mobile number is required').max(20).optional(),
  identifier: z.string().trim().min(5).optional(),
  channel: z.enum(['EMAIL', 'PHONE']).optional(),
});

const otpVerifySchema = z.object({
  fullName: z.string().trim().max(120).optional(),
  email: z.string().trim().email().optional(),
  phone: z.string().trim().max(20).optional(),
  identifier: z.string().trim().min(5),
  channel: z.enum(['EMAIL', 'PHONE']).optional(),
  otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit OTP code'),
});

const createBookingSchema = z.object({
  date: z.string().regex(dateRegex, 'Date must be YYYY-MM-DD'),
  checkOutDate: z.string().regex(dateRegex).optional().nullable(),
  slotId: z.string().uuid('Valid slotId is required'),
  adults: z.coerce.number().int().min(1, 'At least 1 adult is required').max(4, 'Maximum 4 adults allowed'),
  children: z.coerce.number().int().min(0).max(6, 'Maximum 6 children allowed').default(0),
  customerName: z.string().trim().min(2, 'Full name is required').max(120),
  customerEmail: z.string().trim().email('Valid email address is required'),
  customerPhone: z
    .string()
    .trim()
    .min(7, 'Valid mobile number is required')
    .max(20),
  specialRequests: z.string().max(1000).optional().default(''),
  balancePaymentMode: z.enum(['ONLINE', 'IN_PERSON']).optional().default('ONLINE'),
});

const demoPaymentSchema = z.object({
  outcome: z.enum(['SUCCESS', 'FAILED', 'CANCELLED']),
  paymentMethod: z
    .enum([
      'UPI',
      'CARD',
      'NETBANKING',
      'IN_PERSON_UPI',
      'IN_PERSON_CARD',
      'IN_PERSON_NETBANKING',
      'DEMO_CARD',
      'DEMO_UPI',
      'DEMO_NETBANKING',
    ])
    .optional()
    .default('UPI'),
  balancePaymentMode: z.enum(['ONLINE', 'IN_PERSON']).optional(),
  payType: z.enum(['DEPOSIT', 'FULL']).optional().default('DEPOSIT'),
});

const lookupBookingSchema = z.object({
  reference: z.string().trim().min(4),
  email: z.string().trim().email(),
});

const bulkAvailabilitySchema = z.object({
  dates: z.array(z.string().regex(dateRegex)).min(1, 'Select at least one date'),
  slotIds: z.array(z.string().uuid()).optional().default([]), // empty = all active slots
  status: z.enum(['AVAILABLE', 'CLOSED', 'MAINTENANCE', 'BOOKED']),
  customMaxGuests: z.coerce.number().int().min(1).max(200).optional().nullable(),
  customPrice: z.coerce.number().min(0).max(10000000).optional().nullable(),
  reason: z.string().max(300).optional().default(''),
  isHoliday: z.boolean().optional().default(false),
  confirmWithExistingBookings: z.boolean().optional().default(false),
});

const slotSchema = z.object({
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().min(2).max(50).regex(/^[A-Z0-9_]+$/i, 'Code must be alphanumeric/underscore'),
  description: z.string().max(500).optional().default(''),
  bookingModel: z.enum(['TIME_SLOT', 'FULL_DAY', 'OVERNIGHT']),
  startTime: z.string().regex(timeRegex, 'Use HH:MM format'),
  endTime: z.string().regex(timeRegex, 'Use HH:MM format'),
  durationMinutes: z.coerce.number().int().min(30).max(10080),
  maxGuests: z.coerce.number().int().min(1).max(500),
  includedGuests: z.coerce.number().int().min(1).max(500),
  basePrice: z.coerce.number().min(0),
  extraAdultPrice: z.coerce.number().min(0).default(0),
  extraChildPrice: z.coerce.number().min(0).default(0),
  weekendPrice: z.coerce.number().min(0).optional().nullable(),
  holidayPrice: z.coerce.number().min(0).optional().nullable(),
  activeDays: z.array(z.number().int().min(0).max(6)).default([0, 1, 2, 3, 4, 5, 6]),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().default(0),
});

const pricingRuleSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().max(400).optional().default(''),
  ruleType: z.enum(['STANDARD', 'WEEKDAY', 'WEEKEND', 'HOLIDAY', 'SPECIAL_EVENT', 'DISCOUNT', 'EXTRA_CHARGE']),
  slotId: z.string().uuid().optional().nullable(),
  startDate: z.string().regex(dateRegex).optional().nullable(),
  endDate: z.string().regex(dateRegex).optional().nullable(),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).optional().default([]),
  isPercentage: z.boolean().default(false),
  amount: z.coerce.number(),
  priority: z.coerce.number().int().default(10),
  isActive: z.boolean().default(true),
});

const facilitySchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().min(2).max(500),
  icon: z.string().trim().max(50).default('Sparkles'),
  category: z.string().trim().max(50).default('Amenity'),
  isHighlight: z.boolean().default(false),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().default(0),
});

const bookingStatusUpdateSchema = z.object({
  status: z.enum(['PENDING_PAYMENT', 'PENDING_CONFIRMATION', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED']),
  adminRemarks: z.string().max(1000).optional(),
  cancellationReason: z.string().max(500).optional(),
  notifyCustomer: z.boolean().optional().default(true),
});

module.exports = {
  loginSchema,
  forgotPasswordSchema,
  otpRequestSchema,
  otpVerifySchema,
  createBookingSchema,
  demoPaymentSchema,
  lookupBookingSchema,
  bulkAvailabilitySchema,
  slotSchema,
  pricingRuleSchema,
  facilitySchema,
  bookingStatusUpdateSchema,
};
