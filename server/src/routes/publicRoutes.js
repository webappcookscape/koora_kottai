const express = require('express');
const rateLimit = require('express-rate-limit');
const pub = require('../controllers/publicController');

const router = express.Router();

const bookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { success: false, message: 'Too many booking requests. Please try again later.' },
});

router.get('/resort', pub.getPublicResortData);
router.get('/gallery', pub.getPublicGallery);
router.get('/facilities', pub.getPublicFacilities);
router.get('/availability', pub.getAvailability);
router.get('/availability/calendar', pub.getCalendarAvailability);

router.post('/bookings', bookingLimiter, pub.createBooking);
router.get('/bookings/:id', pub.getBookingById);
router.get('/bookings/reference/:reference', pub.getBookingByReference);
router.post('/bookings/lookup', pub.lookupCustomerBooking);
router.post('/bookings/:id/demo-payment', bookingLimiter, pub.processDemoPayment);

module.exports = router;
