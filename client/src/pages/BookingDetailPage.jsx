import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { formatINR, formatReadableDate, formatTime12 } from '../utils/format';

export default function BookingDetailPage() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/bookings/${id}`)
      .then((res) => setBooking(res.data.data))
      .catch((err) => setError(getErrorMessage(err)));
  }, [id]);

  if (!booking && !error) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-forest" />
      </div>
    );
  }

  if (error) {
    return <div className="max-w-lg mx-auto py-20 px-4 text-center text-rose-700">{error}</div>;
  }

  return (
    <div className="max-w-2xl mx-auto py-14 px-4">
      <div className="bg-white rounded-3xl border border-beige shadow-card p-8 space-y-5">
        <h1 className="font-serif text-4xl font-semibold text-forest">
          Booking {booking.reference}
        </h1>
        <p className="text-sm text-ink/75">
          {booking.slot?.name} on {formatReadableDate(booking.bookingDate)} ({formatTime12(booking.startTime)} – {formatTime12(booking.endTime)})
        </p>
        <p className="text-lg font-bold text-forest">Total: {formatINR(booking.totalAmount)}</p>
        <div className="flex gap-3">
          {booking.status === 'PENDING_PAYMENT' ? (
            <Link to={`/payment/${booking.id}`} className="px-6 py-2.5 rounded-full bg-forest text-cream text-sm font-semibold">
              Proceed to Payment
            </Link>
          ) : (
            <Link to={`/booking-confirmation/${booking.reference}`} className="px-6 py-2.5 rounded-full bg-forest text-cream text-sm font-semibold">
              View Confirmation
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
