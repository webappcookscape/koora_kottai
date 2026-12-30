import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  Calendar,
  Clock,
  Users,
  CheckCircle2,
  Loader2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Smartphone,
  CreditCard,
  Landmark,
  Wallet,
  ShieldAlert,
} from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import {
  formatINR,
  formatReadableDate,
  formatTime12,
  getTodayISO,
  SLOT_STATUS_META,
  BOOKING_MODEL_LABEL,
} from '../utils/format';

const PAYMENT_OPTIONS = [
  {
    id: 'UPI',
    label: 'UPI',
    desc: 'GPay, PhonePe, Paytm, BHIM',
    icon: Smartphone,
    isInPerson: false,
  },
  {
    id: 'CARD',
    label: 'Card',
    desc: 'Credit or Debit Card',
    icon: CreditCard,
    isInPerson: false,
  },
  {
    id: 'NETBANKING',
    label: 'Net Banking',
    desc: 'All major Indian banks',
    icon: Landmark,
    isInPerson: false,
  },
  {
    id: 'IN_PERSON',
    label: 'In Person (Deposit First)',
    desc: 'Pay deposit now online, balance at stay',
    icon: Wallet,
    isInPerson: true,
  },
];

export default function BookingModal() {
  const navigate = useNavigate();
  const {
    bookingModalOpen,
    bookingModalInitial,
    closeBookingModal,
    customer,
    isCustomerLoggedIn,
    openOtpModal,
  } = useCustomerAuth();

  const [step, setStep] = useState(1); // 1: Slot Timing, 2: Guest Details, 3: Payment
  const [date, setDate] = useState(getTodayISO());
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);

  const [form, setForm] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    specialRequests: '',
  });

  const [createdBooking, setCreatedBooking] = useState(null);
  const [paymentOption, setPaymentOption] = useState('UPI');
  const [depositChannel, setDepositChannel] = useState('UPI'); // For IN_PERSON deposit payment
  const [payType, setPayType] = useState('DEPOSIT'); // DEPOSIT or FULL

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Reset modal on open
  useEffect(() => {
    if (!bookingModalOpen) return;
    setStep(1);
    setError('');
    setCreatedBooking(null);
    setSelectedSlot(null);
    setDate(bookingModalInitial?.date || getTodayISO());
    setAdults(bookingModalInitial?.adults || 2);
    setChildren(bookingModalInitial?.children || 0);
    setForm({
      customerName: customer?.fullName && customer.fullName !== 'Guest' ? customer.fullName : '',
      customerEmail: customer?.email || '',
      customerPhone: customer?.phone || '',
      specialRequests: '',
    });
  }, [bookingModalOpen, bookingModalInitial, customer]);

  const loadSlots = useCallback(async () => {
    if (!bookingModalOpen) return;
    setLoadingSlots(true);
    setError('');
    try {
      const { data } = await api.get('/availability', { params: { date, adults, children } });
      setSlots(data?.data?.slots || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load available slots.'));
    } finally {
      setLoadingSlots(false);
    }
  }, [bookingModalOpen, date, adults, children]);

  useEffect(() => {
    if (bookingModalOpen && step === 1) loadSlots();
  }, [bookingModalOpen, step, loadSlots]);

  if (!bookingModalOpen) return null;

  const getDateMismatchError = (slot, dateStr) => {
    if (!slot || !dateStr) return '';
    const [y, m, d] = dateStr.split('-').map(Number);
    const dow = new Date(y, m - 1, d).getDay(); // 0=Sun..6=Sat
    const isWeekend = dow === 0 || dow === 6;
    if (slot.code === 'OVERNIGHT_WEEKDAY' && isWeekend) {
      return 'Overnight Stay — Weekday (₹21,000) is only valid on Mon–Fri. Please choose a weekday date or pick the Weekend package.';
    }
    if (slot.code === 'OVERNIGHT_WEEKEND' && !isWeekend) {
      return 'Overnight Stay — Weekend (₹27,000) is only valid on Sat–Sun. Please choose a weekend date or pick the Weekday package.';
    }
    return '';
  };

  const selectedDateError = getDateMismatchError(selectedSlot, date);

  const handleCreateBooking = async (e) => {
    e.preventDefault();
    if (!selectedSlot) return;
    if (selectedDateError) {
      setError(selectedDateError);
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/bookings', {
        date,
        slotId: selectedSlot.slotId,
        adults,
        children,
        customerName: form.customerName.trim(),
        customerEmail: form.customerEmail.trim(),
        customerPhone: form.customerPhone.trim(),
        specialRequests: form.specialRequests.trim(),
        balancePaymentMode: paymentOption === 'IN_PERSON' ? 'IN_PERSON' : 'ONLINE',
      });
      setCreatedBooking(data.data.booking);
      setStep(3);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not reserve slot.'));
      loadSlots();
    } finally {
      setBusy(false);
    }
  };

  const handlePayment = async (outcome) => {
    if (!createdBooking) return;
    setBusy(true);
    setError('');
    try {
      const isInPerson = paymentOption === 'IN_PERSON';
      const backendMethod = isInPerson ? `IN_PERSON_${depositChannel}` : paymentOption;

      const { data } = await api.post(`/bookings/${createdBooking.id}/demo-payment`, {
        outcome,
        paymentMethod: backendMethod,
        balancePaymentMode: isInPerson ? 'IN_PERSON' : 'ONLINE',
        payType: isInPerson ? 'DEPOSIT' : payType,
      });

      if (outcome === 'SUCCESS' && data?.data?.booking?.reference) {
        closeBookingModal();
        navigate(`/booking-confirmation/${data.data.booking.reference}`);
        return;
      }

      setError(data.message || 'Payment not completed.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const activeBookingPricing = createdBooking || selectedSlot?.pricing;
  const totalAmount = Number(activeBookingPricing?.totalAmount || 0);
  const depositAmount = Number(activeBookingPricing?.advanceAmount || totalAmount);
  const payableNow =
    paymentOption === 'IN_PERSON' || payType === 'DEPOSIT' ? depositAmount : totalAmount;
  const remainingAtResort = Math.max(0, totalAmount - payableNow);

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-2xl max-h-[92vh] bg-cream rounded-3xl shadow-2xl border border-beige flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-forest text-cream px-6 py-4 flex items-center justify-between shrink-0">
          <div>
            <span className="text-[10px] uppercase tracking-[0.2em] text-gold-light font-semibold">
              Koorakottai Reservation
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold leading-tight">
              {step === 1 && 'Step 1: Choose Slot & Timing'}
              {step === 2 && 'Step 2: Guest Details'}
              {step === 3 && 'Step 3: Complete Payment'}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeBookingModal}
            className="p-2 rounded-full hover:bg-white/10 text-cream/80"
            aria-label="Close booking modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="bg-white border-b border-beige px-6 py-3 flex items-center gap-3 text-xs shrink-0">
          {[
            { num: 1, label: 'Slot & Timing' },
            { num: 2, label: 'Guest Details' },
            { num: 3, label: 'Payment' },
          ].map((s, idx) => (
            <div key={s.num} className="flex items-center gap-2">
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                  step > s.num
                    ? 'bg-emerald-600 text-white'
                    : step === s.num
                      ? 'bg-forest text-gold-light'
                      : 'bg-beige text-ink/50'
                }`}
              >
                {step > s.num ? <CheckCircle2 className="w-3.5 h-3.5" /> : s.num}
              </span>
              <span className={`font-semibold hidden sm:inline ${step === s.num ? 'text-forest' : 'text-ink/50'}`}>
                {s.label}
              </span>
              {idx < 2 && <div className="w-6 sm:w-10 h-0.5 bg-beige" />}
            </div>
          ))}
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: SLOT & TIMING */}
          {step === 1 && (
            <div className="space-y-4">
              <p className="text-xs text-earth font-medium bg-gold/15 border border-gold/40 rounded-xl px-3.5 py-2">
                Private Stay (Dedicated Kitchen, Adult &amp; Kids Pool, Steam Room, BBQ &amp; Egg-Shaped Outer Bathroom) • <strong>Max 4 adults &amp; 6 children</strong>.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white p-4 rounded-2xl border border-beige">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-earth flex items-center gap-1 mb-1">
                    <Calendar className="w-3 h-3 text-gold-dark" /> Date
                  </label>
                  <input
                    type="date"
                    min={getTodayISO()}
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      setSelectedSlot(null);
                    }}
                    className="w-full h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs font-medium"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-earth flex items-center gap-1 mb-1">
                    <Users className="w-3 h-3 text-gold-dark" /> Adults (Max 4)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={4}
                    value={adults}
                    onChange={(e) => setAdults(Math.min(4, Math.max(1, Number(e.target.value) || 1)))}
                    className="w-full h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs font-medium"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-earth block mb-1">
                    Children (Max 6)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={6}
                    value={children}
                    onChange={(e) => setChildren(Math.min(6, Math.max(0, Number(e.target.value) || 0)))}
                    className="w-full h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs font-medium"
                  />
                </div>
              </div>

              {loadingSlots ? (
                <div className="py-10 text-center">
                  <Loader2 className="w-6 h-6 animate-spin text-forest mx-auto mb-2" />
                  <p className="text-xs text-ink/60">Checking live slot availability...</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {slots.map((slot) => {
                    const meta = SLOT_STATUS_META[slot.status] || SLOT_STATUS_META.CLOSED;
                    const isPicked = selectedSlot?.slotId === slot.slotId;
                    return (
                      <button
                        key={slot.slotId}
                        type="button"
                        disabled={!slot.isBookable}
                        onClick={() => setSelectedSlot(slot)}
                        className={`w-full text-left p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          !slot.isBookable
                            ? 'bg-stone-50 border-stone-200 opacity-60 cursor-not-allowed'
                            : isPicked
                              ? 'bg-white border-forest ring-2 ring-forest/20 shadow-sm'
                              : 'bg-white border-beige hover:border-forest/50'
                        }`}
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-cream border border-beige text-earth">
                              {BOOKING_MODEL_LABEL[slot.bookingModel]}
                            </span>
                            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${meta.badge}`}>
                              {meta.label}
                            </span>
                          </div>
                          <h4 className="font-serif text-xl font-semibold text-forest mt-1">
                            {slot.name}
                          </h4>
                          <p className="text-xs text-ink/65 flex items-center gap-3 mt-0.5">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3 text-gold-dark" />
                              {formatTime12(slot.startTime)} – {formatTime12(slot.endTime)}
                            </span>
                            <span>{slot.remainingCapacity} spots left</span>
                          </p>
                        </div>
                        <div className="sm:text-right shrink-0">
                          <div className="text-lg font-bold text-forest">
                            {formatINR(slot.pricing.totalAmount)}
                          </div>
                          <div className="text-[10px] text-ink/60">
                            Deposit: {formatINR(slot.pricing.advanceAmount)}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {selectedDateError && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                  <span>{selectedDateError}</span>
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  disabled={!selectedSlot || Boolean(selectedDateError)}
                  onClick={() => {
                    setError('');
                    setStep(2);
                  }}
                  className="px-6 py-3 rounded-xl bg-forest hover:bg-forest-light text-cream text-sm font-semibold flex items-center gap-2 disabled:opacity-50"
                >
                  Continue to Details
                  <ArrowRight className="w-4 h-4 text-gold-light" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: GUEST DETAILS */}
          {step === 2 && selectedSlot && (
            <form onSubmit={handleCreateBooking} className="space-y-4">
              <div className="bg-white rounded-2xl border border-beige p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-semibold text-forest">{selectedSlot.name}</p>
                  <p className="text-ink/70">
                    {formatReadableDate(date)} • {formatTime12(selectedSlot.startTime)} –{' '}
                    {formatTime12(selectedSlot.endTime)} • {adults}A{children > 0 ? `, ${children}C` : ''}
                  </p>
                </div>
                <p className="text-base font-bold text-forest">
                  {formatINR(selectedSlot.pricing.totalAmount)}
                </p>
              </div>

              {!isCustomerLoggedIn && (
                <div className="p-3 rounded-xl bg-gold/15 border border-gold/40 flex items-center justify-between gap-2 text-xs">
                  <span className="text-earth-dark">Already visited? Sign in with OTP to auto-fill.</span>
                  <button
                    type="button"
                    onClick={openOtpModal}
                    className="font-bold text-forest underline shrink-0"
                  >
                    OTP Login
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Full Name *"
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  className="sm:col-span-2 h-11 px-3.5 rounded-xl bg-white border border-beige-dark text-sm focus:outline-none focus:border-forest"
                />
                <input
                  type="email"
                  required
                  placeholder="Email Address *"
                  value={form.customerEmail}
                  onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                  className="h-11 px-3.5 rounded-xl bg-white border border-beige-dark text-sm focus:outline-none focus:border-forest"
                />
                <input
                  type="tel"
                  required
                  placeholder="Mobile Number *"
                  value={form.customerPhone}
                  onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                  className="h-11 px-3.5 rounded-xl bg-white border border-beige-dark text-sm focus:outline-none focus:border-forest"
                />
                <textarea
                  rows={2}
                  placeholder="Special Requests (optional)"
                  value={form.specialRequests}
                  onChange={(e) => setForm({ ...form, specialRequests: e.target.value })}
                  className="sm:col-span-2 p-3.5 rounded-xl bg-white border border-beige-dark text-sm focus:outline-none focus:border-forest"
                />
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2.5 rounded-xl border border-beige-dark text-ink text-xs font-semibold flex items-center gap-1.5 hover:bg-white"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Change Slot
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-6 py-3 rounded-xl bg-forest hover:bg-forest-light text-cream text-sm font-semibold flex items-center gap-2 disabled:opacity-60"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  Continue to Payment
                  <ArrowRight className="w-4 h-4 text-gold-light" />
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: PAYMENTS (UPI, CARD, NET BANKING, IN PERSON [DEPOSIT FIRST]) */}
          {step === 3 && createdBooking && (
            <div className="space-y-4">
              <p className="text-xs text-earth font-medium bg-gold/15 border border-gold/40 rounded-xl px-3.5 py-2">
                Private Stay (Dedicated Kitchen, Adult &amp; Kids Pool, Steam Room, BBQ &amp; Egg-Shaped Outer Bathroom) • <strong>Max 4 adults &amp; 6 children</strong>.
              </p>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 flex items-center gap-2 text-xs text-amber-900">
                <ShieldAlert className="w-4 h-4 shrink-0 text-amber-700" />
                <span>
                  <strong>DEMO PAYMENT MODE:</strong> Select a payment option below to simulate the
                  transaction (no real money charged).
                </span>
              </div>

              <div className="bg-white rounded-2xl border border-beige p-4 flex flex-wrap justify-between gap-3 text-xs">
                <div>
                  <p className="text-ink/60">Booking Ref</p>
                  <p className="font-mono font-bold text-forest text-sm">{createdBooking.reference}</p>
                </div>
                <div className="text-right">
                  <p className="text-ink/60">Total Booking</p>
                  <p className="font-bold text-forest text-sm">{formatINR(totalAmount)}</p>
                </div>
              </div>

              {/* Payment Method Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PAYMENT_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = paymentOption === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setPaymentOption(opt.id);
                        if (opt.isInPerson) setPayType('DEPOSIT');
                      }}
                      className={`p-3.5 rounded-2xl border text-left transition-all flex items-start gap-3 ${
                        active
                          ? 'bg-white border-forest ring-2 ring-forest/20 shadow-sm'
                          : 'bg-white/80 border-beige hover:border-forest/40'
                      }`}
                    >
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${active ? 'bg-forest text-gold-light' : 'bg-cream text-forest'}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-ink">{opt.label}</p>
                        <p className="text-[11px] text-ink/65">{opt.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Deposit vs Full toggle for online methods, OR required deposit info for In Person */}
              {paymentOption === 'IN_PERSON' ? (
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 space-y-2.5 text-xs">
                  <p className="font-bold text-emerald-900">
                    In-Person Payment Selected — Deposit Required First
                  </p>
                  <p className="text-emerald-800">
                    To confirm your reservation, pay the <strong>{formatINR(depositAmount)} deposit online now</strong>. The remaining <strong>{formatINR(totalAmount - depositAmount)}</strong> is payable in person at the resort.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {['UPI', 'CARD', 'NETBANKING'].map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => setDepositChannel(ch)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border ${
                          depositChannel === ch
                            ? 'bg-forest text-cream border-forest'
                            : 'bg-white text-ink border-beige-dark'
                        }`}
                      >
                        Deposit via {ch === 'NETBANKING' ? 'Net Banking' : ch}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPayType('DEPOSIT')}
                    className={`flex-1 py-2 rounded-xl border text-xs font-semibold ${
                      payType === 'DEPOSIT' ? 'bg-forest text-cream border-forest' : 'bg-white border-beige text-ink/75'
                    }`}
                  >
                    Pay Deposit ({formatINR(depositAmount)})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayType('FULL')}
                    className={`flex-1 py-2 rounded-xl border text-xs font-semibold ${
                      payType === 'FULL' ? 'bg-forest text-cream border-forest' : 'bg-white border-beige text-ink/75'
                    }`}
                  >
                    Pay Full ({formatINR(totalAmount)})
                  </button>
                </div>
              )}

              {/* Payable Summary */}
              <div className="bg-white rounded-xl border border-beige p-3.5 text-xs space-y-1">
                <div className="flex justify-between font-bold text-sm text-forest">
                  <span>Payable Now</span>
                  <span>{formatINR(payableNow)}</span>
                </div>
                {remainingAtResort > 0 && (
                  <div className="flex justify-between text-ink/65">
                    <span>Remaining Balance ({paymentOption === 'IN_PERSON' ? 'In Person at Stay' : 'At Check-in'})</span>
                    <span>{formatINR(remainingAtResort)}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handlePayment('SUCCESS')}
                  className="w-full py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  {paymentOption === 'IN_PERSON'
                    ? `Pay Deposit ${formatINR(payableNow)} & Confirm`
                    : `Pay ${formatINR(payableNow)} & Confirm`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
