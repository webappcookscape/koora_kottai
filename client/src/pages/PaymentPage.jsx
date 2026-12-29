import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Loader2,
  CreditCard,
  Smartphone,
  Landmark,
  Wallet,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ShieldAlert,
} from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { formatINR, formatReadableDate, formatTime12 } from '../utils/format';

const METHODS = [
  { id: 'UPI', label: 'UPI', desc: 'GPay / PhonePe / Paytm', icon: Smartphone },
  { id: 'CARD', label: 'Card', desc: 'Credit / Debit Card', icon: CreditCard },
  { id: 'NETBANKING', label: 'Net Banking', desc: 'Major Indian Banks', icon: Landmark },
  { id: 'IN_PERSON', label: 'In Person (Deposit First)', desc: 'Deposit online, rest at resort', icon: Wallet },
];

export default function PaymentPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [paymentOption, setPaymentOption] = useState('UPI');
  const [depositChannel, setDepositChannel] = useState('UPI');
  const [payType, setPayType] = useState('DEPOSIT');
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
      const isInPerson = paymentOption === 'IN_PERSON';
      const { data } = await api.post(`/bookings/${id}/demo-payment`, {
        outcome,
        paymentMethod: isInPerson ? `IN_PERSON_${depositChannel}` : paymentOption,
        balancePaymentMode: isInPerson ? 'IN_PERSON' : 'ONLINE',
        payType: isInPerson ? 'DEPOSIT' : payType,
      });

      if (outcome === 'SUCCESS' && data?.data?.booking?.reference) {
        navigate(`/booking-confirmation/${data.data.booking.reference}`);
        return;
      }

      setOutcomeMessage({
        type: outcome === 'FAILED' ? 'error' : 'warning',
        text: data.message,
      });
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

  const totalAmount = Number(booking.totalAmount);
  const depositAmount = Number(booking.advanceAmount) > 0 ? Number(booking.advanceAmount) : totalAmount;
  const payableNow = paymentOption === 'IN_PERSON' || payType === 'DEPOSIT' ? depositAmount : totalAmount;

  return (
    <div className="bg-cream min-h-screen py-12 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-amber-900 uppercase tracking-wide">
              DEMO PAYMENT MODE — No Real Money Charged
            </p>
            <p className="text-xs text-amber-800 mt-1">
              Supports UPI, Card, Net Banking, and In-Person (deposit required first online).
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-cream rounded-2xl p-5 text-sm">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-earth font-semibold">Guest</p>
                <p className="font-semibold text-ink mt-0.5">{booking.customer?.fullName}</p>
                <p className="text-xs text-ink/65">{booking.customer?.email || booking.customer?.phone}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-earth font-semibold">Experience</p>
                <p className="font-semibold text-ink mt-0.5">{booking.slot?.name}</p>
                <p className="text-xs text-ink/65">
                  {formatReadableDate(booking.bookingDate)} • {formatTime12(booking.startTime)} – {formatTime12(booking.endTime)}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-earth font-semibold">Total</p>
                <p className="font-bold text-forest text-lg">{formatINR(totalAmount)}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-earth font-semibold">Payable Now</p>
                <p className="font-bold text-earth text-lg">{formatINR(payableNow)}</p>
              </div>
            </div>

            {outcomeMessage && (
              <div className={`p-4 rounded-xl text-sm flex items-start gap-2.5 ${outcomeMessage.type === 'error' ? 'bg-rose-50 border border-rose-200 text-rose-800' : 'bg-amber-50 border border-amber-200 text-amber-800'}`}>
                {outcomeMessage.type === 'error' ? <XCircle className="w-5 h-5 shrink-0" /> : <AlertTriangle className="w-5 h-5 shrink-0" />}
                <span>{outcomeMessage.text}</span>
              </div>
            )}

            {error && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">{error}</div>
            )}

            {booking.paymentStatus === 'SUCCESSFUL' ? (
              <div className="text-center py-6 space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <p className="font-serif text-2xl font-semibold text-forest">Payment Already Completed</p>
                <Link to={`/booking-confirmation/${booking.reference}`} className="inline-block px-6 py-2.5 rounded-full bg-forest text-cream text-sm font-semibold">
                  View Confirmation
                </Link>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {METHODS.map((m) => {
                    const Icon = m.icon;
                    const active = paymentOption === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setPaymentOption(m.id);
                          if (m.id === 'IN_PERSON') setPayType('DEPOSIT');
                        }}
                        className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-all ${active ? 'border-forest bg-forest/5 ring-2 ring-forest/20' : 'border-beige hover:border-forest/40'}`}
                      >
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${active ? 'bg-forest text-gold-light' : 'bg-cream text-forest'}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-ink">{m.label}</p>
                          <p className="text-xs text-ink/60">{m.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {paymentOption === 'IN_PERSON' ? (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-2 text-xs text-emerald-900">
                    <p className="font-bold">Deposit Required First ({formatINR(depositAmount)})</p>
                    <p>Pay the deposit online now. Balance <strong>{formatINR(totalAmount - depositAmount)}</strong> is due in person at Koorakottai.</p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {['UPI', 'CARD', 'NETBANKING'].map((ch) => (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => setDepositChannel(ch)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${depositChannel === ch ? 'bg-forest text-cream border-forest' : 'bg-white border-beige-dark'}`}
                        >
                          Deposit via {ch === 'NETBANKING' ? 'Net Banking' : ch}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setPayType('DEPOSIT')} className={`flex-1 py-2.5 rounded-xl border text-xs font-semibold ${payType === 'DEPOSIT' ? 'bg-forest text-cream border-forest' : 'border-beige'}`}>
                      Pay Deposit ({formatINR(depositAmount)})
                    </button>
                    <button type="button" onClick={() => setPayType('FULL')} className={`flex-1 py-2.5 rounded-xl border text-xs font-semibold ${payType === 'FULL' ? 'bg-forest text-cream border-forest' : 'border-beige'}`}>
                      Pay Full ({formatINR(totalAmount)})
                    </button>
                  </div>
                )}

                <div className="space-y-3 pt-2">
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => handleDemoPayment('SUCCESS')}
                    className="w-full py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
                  >
                    {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                    {paymentOption === 'IN_PERSON'
                      ? `Pay Deposit ${formatINR(payableNow)} & Confirm`
                      : `Pay Now ${formatINR(payableNow)} (Simulate Success)`}
                  </button>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button type="button" disabled={processing} onClick={() => handleDemoPayment('FAILED')} className="py-3 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 font-semibold text-xs">
                      Simulate Failed Payment
                    </button>
                    <button type="button" disabled={processing} onClick={() => handleDemoPayment('CANCELLED')} className="py-3 rounded-xl border border-stone-300 bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold text-xs">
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
