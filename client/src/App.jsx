import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ResortProvider } from './context/ResortContext';
import { AuthProvider } from './context/AuthContext';
import { CustomerAuthProvider } from './context/CustomerAuthContext';
import CustomerOtpModal from './components/CustomerOtpModal';
import BookingModal from './components/BookingModal';
import PublicLayout from './layouts/PublicLayout';

import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import FacilitiesPage from './pages/FacilitiesPage';
import GalleryPage from './pages/GalleryPage';
import AvailabilityPage from './pages/AvailabilityPage';
import BookingDetailPage from './pages/BookingDetailPage';
import PaymentPage from './pages/PaymentPage';
import BookingConfirmationPage from './pages/BookingConfirmationPage';
import MyBookingPage from './pages/MyBookingPage';
import ContactPage from './pages/ContactPage';
import PolicyPage from './pages/PolicyPage';

import AdminLayout from './admin/AdminLayout';
import AdminLoginPage from './admin/AdminLoginPage';
import AdminDashboardPage from './admin/AdminDashboardPage';
import AdminBookingsPage from './admin/AdminBookingsPage';
import AdminBookingDetailPage from './admin/AdminBookingDetailPage';
import AdminAvailabilityPage from './admin/AdminAvailabilityPage';
import AdminSlotsPage from './admin/AdminSlotsPage';
import AdminPricingPage from './admin/AdminPricingPage';
import AdminCustomersPage from './admin/AdminCustomersPage';
import AdminPaymentsPage from './admin/AdminPaymentsPage';
import AdminGalleryPage from './admin/AdminGalleryPage';
import AdminFacilitiesPage from './admin/AdminFacilitiesPage';
import AdminSettingsPage from './admin/AdminSettingsPage';
import AdminReportsPage from './admin/AdminReportsPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CustomerAuthProvider>
          <ResortProvider>
            <CustomerOtpModal />
            <BookingModal />
            <Routes>
            {/* Public Resort Website */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/facilities" element={<FacilitiesPage />} />
              <Route path="/gallery" element={<GalleryPage />} />
              <Route path="/availability" element={<AvailabilityPage />} />
              <Route path="/booking/:id" element={<BookingDetailPage />} />
              <Route path="/payment/:id" element={<PaymentPage />} />
              <Route path="/booking-confirmation/:reference" element={<BookingConfirmationPage />} />
              <Route path="/my-booking" element={<MyBookingPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/terms" element={<PolicyPage type="terms" />} />
              <Route path="/privacy" element={<PolicyPage type="privacy" />} />
              <Route path="/cancellation-policy" element={<PolicyPage type="cancellation" />} />
            </Route>

            {/* Admin Auth */}
            <Route path="/admin/login" element={<AdminLoginPage />} />

            {/* Protected Admin Dashboard */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="bookings" element={<AdminBookingsPage />} />
              <Route path="bookings/:id" element={<AdminBookingDetailPage />} />
              <Route path="availability" element={<AdminAvailabilityPage />} />
              <Route path="slots" element={<AdminSlotsPage />} />
              <Route path="pricing" element={<AdminPricingPage />} />
              <Route path="customers" element={<AdminCustomersPage />} />
              <Route path="payments" element={<AdminPaymentsPage />} />
              <Route path="gallery" element={<AdminGalleryPage />} />
              <Route path="facilities" element={<AdminFacilitiesPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
              <Route path="reports" element={<AdminReportsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </ResortProvider>
        </CustomerAuthProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
