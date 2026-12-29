import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Loader2, AlertCircle, Calendar, ArrowRight } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { formatINR, formatReadableDate, formatTime12, BOOKING_STATUS_BADGE, PAYMENT_STATUS_BADGE } from '../utils/format';

export default function MyBookingPage() {
  const [reference, setReference] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [booking, setBooking] = useState(null);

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
    <div className="bg-cream min-h-screen py-16 px-4">
      <div className="max-w-xl mx-auto space-y-8">
        <div className="text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-dark">
            Manage Reservation
          </span>
          <h1 className="font-serif text-5xl font-semibold text-forest mt-1">My Booking</h1>
          <p className="text-sm text-ink/70 mt-2">
            Enter your booking reference number and email address to view your status or complete payment.
          </p>
        </div>

        <form onSubmit={handleLookup} className="bg-white rounded-3xl border border-beige shadow-card p-6 sm:p-8 space-y-4">
          <input
            type="text"
            required
            placeholder="Booking Reference (e.g. KK-20261229-4821)"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            className="w-full h-12 px-4 rounded-xl bg-cream border border-beige-dark text-sm focus:outline-none focus:border-forest"
          />
          <input
            type="email"
            required
            placeholder="Email address used during booking"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-12 px-4 rounded-xl bg-cream border border-beige-dark text-sm focus:outline-none focus:border-forest"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 rounded-xl bg-forest hover:bg-forest-light text-cream text-sm font-semibold flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4 text-gold-light" />}
            Find Reservation
          </button>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </form>

        {booking && (
          <div className="bg-white rounded-3xl border border-beige shadow-soft p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-beige">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-earth font-semibold">Reference</p>
                <p className="font-mono font-bold text-forest text-lg">{booking.reference}</p>
              </div>
              <div className="flex gap-2">
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${BOOKING_STATUS_BADGE[booking.status] || ''}`}>
                  {booking.status}
                </span>
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${PAYMENT_STATUS_BADGE[booking.paymentStatus] || ''}`}>
                  {booking.paymentStatus}
                </span>
              </div>
            </div>

            <div className="text-sm space-y-2">
              <div className="flex items-center gap-2 font-semibold text-ink">
                <Calendar className="w-4 h-4 text-forest" />
                {booking.slot?.name} — {formatReadableDate(booking.bookingDate)} ({formatTime12(booking.startTime)} – {formatTime12(booking.endTime)})
              </div>
              <p className="text-ink/75">
                Guests: {booking.adults} Adult(s){booking.children > 0 ? `, ${booking.children} Child(ren)` : ''}
              </p>
              <p className="font-bold text-forest">Total: {formatINR(booking.totalAmount)}</p>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              {booking.paymentStatus !== 'SUCCESSFUL' && booking.status === 'PENDING_PAYMENT' ? (
                <Link
                  to={`/payment/${booking.id}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
                >
                  Complete Payment
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              ) : (
                <Link
                  to={`/booking-confirmation/${booking.reference}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-forest text-cream text-xs font-semibold hover:bg-forest-light"
                >
                  View Receipt
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
