import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Loader2, CreditCard, CheckCircle2, AlertTriangle, XCircle, ShieldAlert } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { formatINR, formatReadableDate, formatTime12 } from '../utils/format';

export default function PaymentPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('DEMO_CARD');
  const [outcomeMessage, setOutcomeMessage] = useState(null);

  useEffect(() => {
    api
      .get(`/bookings/${id}`)
      .then((res) => {
        if (res.data?.success) setBooking(res.data.data);
      })
      .catch((err) => setError(getErrorMessage(err, 'Booking not found.')))
      .finally(() => setLoading(false));
  }, [id]);

  const handleDemoPayment = async (outcome) => {
    setProcessing(true);
    setOutcomeMessage(null);
    setError('');

    try {
      const { data } = await api.post(`/bookings/${id}/demo-payment`, {
        outcome,
        paymentMethod,
      });

      if (outcome === 'SUCCESS' && data?.data?.booking?.reference) {
        navigate(`/booking-confirmation/${data.data.booking.reference}`);
        return;
      }

      setOutcomeMessage({
        type: outcome === 'FAILED' ? 'error' : 'warning',
        text: data.message,
      });
      // Reload booking status
      const refreshed = await api.get(`/bookings/${id}`);
      if (refreshed.data?.success) setBooking(refreshed.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setProcessing(false);
    }
  };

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
        <Link to="/availability" className="inline-block mt-6 px-6 py-2.5 rounded-full bg-forest text-cream text-sm font-semibold">
          Back to Availability
        </Link>
      </div>
    );
  }

  const amountPayable = Number(booking.advanceAmount) > 0 ? booking.advanceAmount : booking.totalAmount;

  return (
    <div className="bg-cream min-h-screen py-12 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Prominent DEMO MODE Banner */}
        <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-amber-900 uppercase tracking-wide">
              DEMO PAYMENT MODE — No Real Money Charged
            </p>
            <p className="text-xs text-amber-800 mt-1 leading-relaxed">
              This payment interface is intentionally simulated for testing. Transactions and status
              updates are stored in PostgreSQL and designed so Razorpay can be connected later
              without rewriting bookings.
            </p>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-beige shadow-soft overflow-hidden">
          <div className="bg-forest text-cream px-6 sm:px-8 py-6">
            <span className="text-[11px] uppercase tracking-[0.2em] text-gold-light font-semibold">
              Booking Reference: {booking.reference}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold mt-1">
              Complete Payment
            </h1>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* Booking Recap */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-cream rounded-2xl p-5 text-sm">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-earth font-semibold">Guest</p>
                <p className="font-semibold text-ink mt-0.5">{booking.customer?.fullName}</p>
                <p className="text-xs text-ink/65">{booking.customer?.email}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-earth font-semibold">Experience</p>
                <p className="font-semibold text-ink mt-0.5">{booking.slot?.name}</p>
                <p className="text-xs text-ink/65">
                  {formatReadableDate(booking.bookingDate)} • {formatTime12(booking.startTime)} –{' '}
                  {formatTime12(booking.endTime)}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-earth font-semibold">Total Amount</p>
                <p className="font-bold text-forest text-lg">{formatINR(booking.totalAmount)}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-earth font-semibold">
                  Advance Due Now
                </p>
                <p className="font-bold text-earth text-lg">{formatINR(amountPayable)}</p>
              </div>
            </div>

            {outcomeMessage && (
              <div
                className={`p-4 rounded-xl text-sm flex items-start gap-2.5 ${
                  outcomeMessage.type === 'error'
                    ? 'bg-rose-50 border border-rose-200 text-rose-800'
                    : 'bg-amber-50 border border-amber-200 text-amber-800'
                }`}
              >
                {outcomeMessage.type === 'error' ? (
                  <XCircle className="w-5 h-5 shrink-0" />
                ) : (
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                )}
                <span>{outcomeMessage.text}</span>
              </div>
            )}

            {error && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
                {error}
              </div>
            )}

            {booking.paymentStatus === 'SUCCESSFUL' ? (
              <div className="text-center py-6 space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <p className="font-serif text-2xl font-semibold text-forest">Payment Already Completed</p>
                <Link
                  to={`/booking-confirmation/${booking.reference}`}
                  className="inline-block px-6 py-2.5 rounded-full bg-forest text-cream text-sm font-semibold"
                >
                  View Confirmation
                </Link>
              </div>
            ) : (
              <>
                {/* Method selector */}
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-earth mb-2.5">
                    Select Simulated Payment Method
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { id: 'DEMO_CARD', label: 'Demo Card' },
                      { id: 'DEMO_UPI', label: 'Demo UPI' },
                      { id: 'DEMO_NETBANKING', label: 'Net Banking' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id)}
                        className={`py-3 rounded-xl border text-xs font-semibold transition-all ${
                          paymentMethod === m.id
                            ? 'border-forest bg-forest/10 text-forest'
                            : 'border-beige text-ink/75 hover:bg-cream'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Action buttons */}
                <div className="space-y-3 pt-2">
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => handleDemoPayment('SUCCESS')}
                    className="w-full h-13 py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
                  >
                    {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
                    Pay Now {formatINR(amountPayable)} (Simulate Success)
                  </button>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={processing}
                      onClick={() => handleDemoPayment('FAILED')}
                      className="py-3 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 font-semibold text-xs disabled:opacity-60"
                    >
                      Simulate Failed Payment
                    </button>
                    <button
                      type="button"
                      disabled={processing}
                      onClick={() => handleDemoPayment('CANCELLED')}
                      className="py-3 rounded-xl border border-stone-300 bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold text-xs disabled:opacity-60"
                    >
                      Simulate Cancel Payment
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
