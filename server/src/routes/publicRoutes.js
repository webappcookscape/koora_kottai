const express = require('express');
const rateLimit = require('express-rate-limit');
const pub = require('../controllers/publicController');
const custAuth = require('../controllers/customerAuthController');
const { requireCustomerAuth, optionalCustomerAuth } = require('../middleware/customerAuth');

const router = express.Router();

const bookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { success: false, message: 'Too many booking requests. Please try again later.' },
});

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: { success: false, message: 'Too many OTP requests. Please wait a few minutes.' },
});

// Customer OTP Auth
router.post('/auth/otp/request', otpLimiter, custAuth.requestOtp);
router.post('/auth/otp/verify', otpLimiter, custAuth.verifyOtp);
router.get('/auth/me', requireCustomerAuth, custAuth.getCustomerMe);
router.put('/auth/me', requireCustomerAuth, custAuth.updateCustomerProfile);
router.get('/auth/my-bookings', requireCustomerAuth, custAuth.getMyBookings);

router.get('/resort', pub.getPublicResortData);
router.get('/gallery', pub.getPublicGallery);
router.get('/facilities', pub.getPublicFacilities);
router.get('/availability', pub.getAvailability);
router.get('/availability/calendar', pub.getCalendarAvailability);

router.post('/bookings', bookingLimiter, optionalCustomerAuth, pub.createBooking);
router.get('/bookings/:id', pub.getBookingById);
router.get('/bookings/reference/:reference', pub.getBookingByReference);
router.post('/bookings/lookup', pub.lookupCustomerBooking);
router.post('/bookings/:id/demo-payment', bookingLimiter, pub.processDemoPayment);

module.exports = router;
