const express = require('express');
const rateLimit = require('express-rate-limit');
const { requireAdminAuth } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');
const auth = require('../controllers/adminAuthController');
const admin = require('../controllers/adminController');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, message: 'Too many login attempts. Please wait and try again.' },
});

// Public admin auth endpoints
router.post('/auth/login', authLimiter, auth.adminLogin);
router.post('/auth/forgot-password', authLimiter, auth.forgotPasswordDemo);

// Protected routes below
router.use(requireAdminAuth);

router.get('/auth/me', auth.getMe);
router.post('/auth/logout', auth.adminLogout);

// Dashboard
router.get('/dashboard', admin.getDashboardStats);

// Bookings
router.get('/bookings', admin.listBookings);
router.get('/bookings/export/csv', admin.exportBookingsCsv);
router.get('/bookings/:id', admin.getBookingDetail);
router.patch('/bookings/:id/status', admin.updateBookingStatus);
router.patch('/bookings/:id/details', admin.updateBookingCustomerDetails);
router.post('/bookings/:id/resend-email', admin.resendBookingEmail);

// Availability & Opening/Closing Slots
router.get('/availability/calendar', admin.getAdminAvailabilityCalendar);
router.get('/availability/date', admin.getAdminAvailabilityDate);
router.post('/availability/bulk', admin.bulkUpdateAvailability);

// Slot templates
router.get('/slots', admin.listSlots);
router.post('/slots', admin.createSlot);
router.put('/slots/:id', admin.updateSlot);
router.delete('/slots/:id', admin.deleteSlot);

// Pricing Rules
router.get('/pricing-rules', admin.listPricingRules);
router.post('/pricing-rules', admin.createPricingRule);
router.put('/pricing-rules/:id', admin.updatePricingRule);
router.delete('/pricing-rules/:id', admin.deletePricingRule);

// Customers
router.get('/customers', admin.listCustomers);
router.get('/customers/export/csv', admin.exportCustomersCsv);

// Payments
router.get('/payments', admin.listPayments);
router.get('/payments/export/csv', admin.exportPaymentsCsv);

// Gallery
router.get('/gallery', admin.listGallery);
router.post('/gallery', uploadImage.single('image'), admin.createGalleryItem);
router.put('/gallery/:id', uploadImage.single('image'), admin.updateGalleryItem);
router.delete('/gallery/:id', admin.deleteGalleryItem);

// Facilities
router.get('/facilities', admin.listFacilities);
router.post('/facilities', admin.createFacility);
router.put('/facilities/:id', admin.updateFacility);
router.delete('/facilities/:id', admin.deleteFacility);

// Settings
router.get('/settings', admin.getSettings);
router.put('/settings', admin.updateSettings);

// Reports / Email logs / Audit logs
router.get('/reports', admin.getReportsSummary);

module.exports = router;
