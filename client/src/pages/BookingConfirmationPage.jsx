import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle2, Loader2, Printer, Calendar, Clock, Users } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { formatINR, formatReadableDate, formatTime12, BOOKING_STATUS_BADGE, PAYMENT_STATUS_BADGE } from '../utils/format';

export default function BookingConfirmationPage() {
  const { reference } = useParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/bookings/reference/${reference}`)
      .then((res) => {
        if (res.data?.success) setBooking(res.data.data);
      })
      .catch((err) => setError(getErrorMessage(err, 'Confirmation not found.')))
      .finally(() => setLoading(false));
  }, [reference]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-forest" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="max-w-lg mx-auto py-20 px-4 text-center">
        <h2 className="font-serif text-3xl text-forest">Booking Not Found</h2>
        <p className="text-sm text-ink/70 mt-2">{error}</p>
        <Link to="/my-booking" className="inline-block mt-6 px-6 py-2.5 rounded-full bg-forest text-cream text-sm font-semibold">
          Find My Booking
        </Link>
      </div>
    );
  }

  const latestPayment = booking.payments?.[0];

  return (
    <div className="bg-cream min-h-screen py-14 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-beige shadow-soft overflow-hidden">
        <div className="bg-forest text-cream p-8 text-center">
          <CheckCircle2 className="w-14 h-14 text-gold-light mx-auto mb-3" />
          <span className="text-xs uppercase tracking-[0.22em] text-gold-light font-semibold">
            Reservation Confirmed
          </span>
          <h1 className="font-serif text-4xl font-semibold mt-1">
            We Look Forward to Welcoming You
          </h1>
          <p className="text-sm text-cream/80 mt-2">
            Booking Reference: <strong className="text-white tracking-wider">{booking.reference}</strong>
          </p>
        </div>

        <div className="p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${BOOKING_STATUS_BADGE[booking.status] || ''}`}>
              Booking: {booking.status}
            </span>
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${PAYMENT_STATUS_BADGE[booking.paymentStatus] || ''}`}>
              Payment: {booking.paymentStatus}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-cream rounded-2xl p-5 text-center text-sm">
            <div>
              <Calendar className="w-4 h-4 text-forest mx-auto mb-1" />
              <p className="text-[11px] uppercase text-earth font-semibold">Date</p>
              <p className="font-semibold text-ink">{formatReadableDate(booking.bookingDate)}</p>
            </div>
            <div>
              <Clock className="w-4 h-4 text-forest mx-auto mb-1" />
              <p className="text-[11px] uppercase text-earth font-semibold">{booking.slot?.name}</p>
              <p className="font-semibold text-ink">
                {formatTime12(booking.startTime)} – {formatTime12(booking.endTime)}
              </p>
            </div>
            <div>
              <Users className="w-4 h-4 text-forest mx-auto mb-1" />
              <p className="text-[11px] uppercase text-earth font-semibold">Guests</p>
              <p className="font-semibold text-ink">
                {booking.adults}A{booking.children > 0 ? `, ${booking.children}C` : ''}
              </p>
            </div>
          </div>

          <div className="space-y-2 text-sm border-t border-beige pt-5">
            <div className="flex justify-between">
              <span className="text-ink/70">Guest Name</span>
              <span className="font-semibold">{booking.customer?.fullName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink/70">Email</span>
              <span className="font-medium">{booking.customer?.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink/70">Phone</span>
              <span className="font-medium">{booking.customer?.phone}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-beige/60">
              <span className="text-ink/70">Total Amount</span>
              <span className="font-bold text-forest">{formatINR(booking.totalAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink/70">Advance Paid</span>
              <span className="font-semibold text-emerald-700">{formatINR(booking.advanceAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink/70">Remaining at Resort</span>
              <span className="font-semibold">{formatINR(booking.remainingAmount)}</span>
            </div>
            {latestPayment && (
              <div className="flex justify-between text-xs text-ink/60 pt-2">
                <span>Payment Reference ({latestPayment.mode})</span>
                <span className="font-mono">{latestPayment.paymentReference}</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-4 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-forest text-forest text-sm font-semibold hover:bg-forest/5"
            >
              <Printer className="w-4 h-4" />
              Print Receipt
            </button>
            <Link
              to="/"
              className="inline-flex items-center px-6 py-2.5 rounded-full bg-forest text-cream text-sm font-semibold hover:bg-forest-light"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
