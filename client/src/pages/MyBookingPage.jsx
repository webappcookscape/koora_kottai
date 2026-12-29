import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Loader2, AlertCircle, Calendar, ArrowRight, ShieldCheck } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { formatINR, formatReadableDate, formatTime12, BOOKING_STATUS_BADGE, PAYMENT_STATUS_BADGE } from '../utils/format';

export default function MyBookingPage() {
  const { isCustomerLoggedIn, customer, openOtpModal } = useCustomerAuth();
  const [myBookings, setMyBookings] = useState([]);
  const [loadingMy, setLoadingMy] = useState(false);

  const [reference, setReference] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [booking, setBooking] = useState(null);

  useEffect(() => {
    if (!isCustomerLoggedIn) {
      setMyBookings([]);
      return;
    }
    setLoadingMy(true);
    api
      .get('/auth/my-bookings')
      .then((res) => setMyBookings(res.data?.data || []))
      .catch(() => {})
      .finally(() => setLoadingMy(false));
  }, [isCustomerLoggedIn]);

  const handleLookup = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setBooking(null);

    try {
      const { data } = await api.post('/bookings/lookup', {
        reference: reference.trim(),
        email: email.trim(),
      });
      if (data?.success) setBooking(data.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not find a matching booking.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-cream min-h-screen py-14 px-4">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-dark">
            Manage Reservations
          </span>
          <h1 className="font-serif text-5xl font-semibold text-forest mt-1">My Bookings</h1>
        </div>

        {/* OTP Login Card OR Logged-in Bookings List */}
        {!isCustomerLoggedIn ? (
          <div className="bg-white rounded-3xl border border-gold/40 shadow-card p-6 sm:p-8 text-center space-y-4">
            <ShieldCheck className="w-10 h-10 text-forest mx-auto" />
            <h2 className="font-serif text-3xl font-semibold text-forest">Sign In with OTP</h2>
            <p className="text-sm text-ink/75 max-w-md mx-auto">
              Verify your <strong>email address</strong> or <strong>mobile number</strong> via OTP
              to view all your Koorakottai bookings in one place.
            </p>
            <button
              type="button"
              onClick={openOtpModal}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-forest hover:bg-forest-light text-cream text-sm font-semibold"
            >
              Sign In with OTP
              <ArrowRight className="w-4 h-4 text-gold-light" />
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-3xl font-semibold text-forest">
                Welcome, {customer?.fullName || 'Guest'}
              </h2>
              <span className="text-xs text-ink/65">
                {customer?.email || customer?.phone}
              </span>
            </div>
            {loadingMy ? (
              <div className="py-10 text-center"><Loader2 className="w-6 h-6 animate-spin text-forest mx-auto" /></div>
            ) : myBookings.length === 0 ? (
              <div className="bg-white rounded-2xl border border-beige p-8 text-center text-sm text-ink/65">
                No reservations found for your account yet.
              </div>
            ) : (
              myBookings.map((b) => (
                <div key={b.id} className="bg-white rounded-2xl border border-beige shadow-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-forest">{b.reference}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${BOOKING_STATUS_BADGE[b.status] || ''}`}>
                        {b.status}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${PAYMENT_STATUS_BADGE[b.paymentStatus] || ''}`}>
                        {b.paymentStatus}
                      </span>
                    </div>
                    <p className="font-serif text-2xl font-semibold text-forest">{b.slot?.name}</p>
                    <p className="text-xs text-ink/70 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-gold-dark" />
                      {formatReadableDate(b.bookingDate)} ({formatTime12(b.startTime)} – {formatTime12(b.endTime)})
                    </p>
                  </div>
                  <div className="sm:text-right space-y-2">
                    <p className="text-lg font-bold text-forest">{formatINR(b.totalAmount)}</p>
                    {b.paymentStatus !== 'SUCCESSFUL' && b.status === 'PENDING_PAYMENT' ? (
                      <Link
                        to={`/payment/${b.id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-700 text-white text-xs font-semibold"
                      >
                        Pay Now <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    ) : (
                      <Link
                        to={`/booking-confirmation/${b.reference}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-forest text-cream text-xs font-semibold"
                      >
                        View Receipt <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Fallback Reference + Email Lookup */}
        <form onSubmit={handleLookup} className="bg-white rounded-3xl border border-beige shadow-card p-6 space-y-4">
          <h3 className="font-serif text-2xl font-semibold text-forest">Or Look Up by Reference</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Reference (e.g. KK-20261229-4821)"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              className="h-11 px-3.5 rounded-xl bg-cream border border-beige-dark text-sm"
            />
            <input
              type="email"
              required
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 px-3.5 rounded-xl bg-cream border border-beige-dark text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl bg-forest hover:bg-forest-light text-cream text-sm font-semibold flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4 text-gold-light" />}
            Find Reservation
          </button>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {booking && (
            <div className="p-4 rounded-2xl bg-cream border border-beige space-y-2 text-sm">
              <div className="flex justify-between items-center">
                <span className="font-mono font-bold text-forest">{booking.reference}</span>
                <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${BOOKING_STATUS_BADGE[booking.status] || ''}`}>
                  {booking.status}
                </span>
              </div>
              <p className="text-xs text-ink/75">
                {booking.slot?.name} — {formatReadableDate(booking.bookingDate)} • {formatINR(booking.totalAmount)}
              </p>
              <Link
                to={booking.paymentStatus !== 'SUCCESSFUL' && booking.status === 'PENDING_PAYMENT' ? `/payment/${booking.id}` : `/booking-confirmation/${booking.reference}`}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-forest underline"
              >
                {booking.paymentStatus !== 'SUCCESSFUL' && booking.status === 'PENDING_PAYMENT' ? 'Complete Payment' : 'View Receipt'} →
              </Link>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
