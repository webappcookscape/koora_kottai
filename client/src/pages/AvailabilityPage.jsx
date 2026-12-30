import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Users,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Info,
  ArrowRight,
} from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { useResort } from '../context/ResortContext';
import {
  formatINR,
  formatReadableDate,
  formatTime12,
  getTodayISO,
  SLOT_STATUS_META,
  BOOKING_MODEL_LABEL,
} from '../utils/format';

export default function AvailabilityPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { settings } = useResort();

  const [date, setDate] = useState(searchParams.get('date') || getTodayISO());
  const [checkOutDate, setCheckOutDate] = useState(searchParams.get('checkOut') || '');
  const [adults, setAdults] = useState(Math.min(4, Math.max(1, Number(searchParams.get('adults') || 2))));
  const [children, setChildren] = useState(Math.min(6, Math.max(0, Number(searchParams.get('children') || 0))));
  const [modelFilter, setModelFilter] = useState(searchParams.get('model') || '');

  const [calendarDays, setCalendarDays] = useState([]);
  const [availability, setAvailability] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedSlot, setSelectedSlot] = useState(null);
  const [form, setForm] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    specialRequests: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const totalGuests = adults + children;

  const fetchCalendar = useCallback(async () => {
    try {
      const start = getTodayISO();
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + 27);
      const end = `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')}`;
      const { data } = await api.get('/availability/calendar', {
        params: { start, end, guests: totalGuests },
      });
      if (data?.success) setCalendarDays(data.data.days || []);
    } catch {
      // handled alongside date fetch
    }
  }, [totalGuests]);

  const fetchDateAvailability = useCallback(async () => {
    setLoading(true);
    setError('');
    setSelectedSlot(null);
    try {
      const { data } = await api.get('/availability', {
        params: { date, adults, children },
      });
      if (data?.success) {
        setAvailability(data.data);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load slot availability. Please ensure the backend and PostgreSQL are running.'));
    } finally {
      setLoading(false);
    }
  }, [date, adults, children]);

  useEffect(() => {
    fetchCalendar();
  }, [fetchCalendar]);

  useEffect(() => {
    fetchDateAvailability();
    const params = new URLSearchParams({
      date,
      adults: String(adults),
      children: String(children),
    });
    if (modelFilter) params.set('model', modelFilter);
    setSearchParams(params, { replace: true });
  }, [date, adults, children, modelFilter, fetchDateAvailability, setSearchParams]);

  const displayedSlots = (availability?.slots || []).filter((s) =>
    modelFilter ? s.bookingModel === modelFilter : true
  );

  const getDateMismatchError = (slot, dateStr) => {
    if (!slot || !dateStr) return '';
    const [y, m, d] = dateStr.split('-').map(Number);
    const dow = new Date(y, m - 1, d).getDay();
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

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSlot) return;
    if (selectedDateError) {
      setSubmitError(selectedDateError);
      return;
    }
    setSubmitting(true);
    setSubmitError('');

    try {
      const { data } = await api.post('/bookings', {
        date,
        checkOutDate: selectedSlot.bookingModel === 'OVERNIGHT' && checkOutDate ? checkOutDate : null,
        slotId: selectedSlot.slotId,
        adults,
        children,
        customerName: form.customerName.trim(),
        customerEmail: form.customerEmail.trim(),
        customerPhone: form.customerPhone.trim(),
        specialRequests: form.specialRequests.trim(),
      });

      if (data?.success && data.data?.booking?.id) {
        navigate(`/payment/${data.data.booking.id}`);
      }
    } catch (err) {
      setSubmitError(getErrorMessage(err, 'Could not complete reservation.'));
      // Refresh live availability in case another guest just took the slot
      fetchDateAvailability();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-cream min-h-screen pb-20">
      {/* Header */}
      <section className="bg-forest text-cream py-12 px-4">
        <div className="max-w-7xl mx-auto">
          <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-light">
            Live Stay Availability
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold mt-1">
            Reserve Your Experience
          </h1>
          <p className="text-sm text-cream/80 mt-2 max-w-2xl">
            Real-time slot status synced directly from the stay database (Asia/Kolkata timezone).
            {settings?.isDemoPricing && ' Prices shown are sample demo rates until configured by the owner.'}
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 space-y-8">
        {/* Search Controls Card */}
        <div className="bg-white rounded-2xl border border-beige shadow-soft p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-3">
            <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-earth mb-1.5">
              <Calendar className="w-3.5 h-3.5 text-gold-dark" />
              Preferred Date
            </label>
            <input
              type="date"
              min={getTodayISO()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-cream border border-beige-dark text-sm font-medium focus:outline-none focus:border-forest"
            />
          </div>

          <div className="md:col-span-2">
            <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-earth mb-1.5">
              <Users className="w-3.5 h-3.5 text-gold-dark" />
              Adults (Max 4)
            </label>
            <input
              type="number"
              min={1}
              max={4}
              value={adults}
              onChange={(e) => setAdults(Math.min(4, Math.max(1, Number(e.target.value) || 1)))}
              className="w-full h-11 px-3 rounded-xl bg-cream border border-beige-dark text-sm font-medium focus:outline-none focus:border-forest"
            />
          </div>

          <div className="md:col-span-2">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-earth mb-1.5 block">
              Children (Max 6)
            </label>
            <input
              type="number"
              min={0}
              max={6}
              value={children}
              onChange={(e) => setChildren(Math.min(6, Math.max(0, Number(e.target.value) || 0)))}
              className="w-full h-11 px-3 rounded-xl bg-cream border border-beige-dark text-sm font-medium focus:outline-none focus:border-forest"
            />
          </div>

          <div className="md:col-span-3">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-earth mb-1.5 block">
              Booking Model
            </label>
            <select
              value={modelFilter}
              onChange={(e) => setModelFilter(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-cream border border-beige-dark text-sm font-medium focus:outline-none focus:border-forest"
            >
              <option value="">All Experiences</option>
              <option value="TIME_SLOT">Time Session</option>
              <option value="FULL_DAY">Full Day Escape</option>
              <option value="OVERNIGHT">Overnight Stay</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              onClick={fetchDateAvailability}
              className="w-full h-11 rounded-xl bg-forest text-cream text-sm font-semibold hover:bg-forest-light transition-colors"
            >
              Refresh Live
            </button>
          </div>
        </div>

        {/* Visual 28-day Availability Strip / Calendar */}
        {calendarDays.length > 0 && (
          <div className="bg-white rounded-2xl border border-beige shadow-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="font-serif text-2xl font-semibold text-forest">
                Upcoming 4 Weeks Availability
              </h2>
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium">
                {Object.entries(SLOT_STATUS_META).map(([key, meta]) => (
                  <span key={key} className="inline-flex items-center gap-1.5 text-ink/75">
                    <span className={`w-2.5 h-2.5 rounded-full ${meta.dot}`} />
                    {meta.label}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-14 gap-2">
              {calendarDays.map((day) => {
                const meta = SLOT_STATUS_META[day.overallStatus] || SLOT_STATUS_META.CLOSED;
                const isSelected = day.date === date;
                const [, m, dNum] = day.date.split('-');
                const dt = new Date(Number(day.date.slice(0, 4)), Number(m) - 1, Number(dNum));
                const weekday = dt.toLocaleDateString('en-IN', { weekday: 'short' });
                const monthShort = dt.toLocaleDateString('en-IN', { month: 'short' });

                return (
                  <button
                    key={day.date}
                    type="button"
                    onClick={() => setDate(day.date)}
                    className={`p-2 rounded-xl border text-center transition-all ${meta.calendarCell} ${
                      isSelected ? 'ring-2 ring-forest scale-[1.03] shadow-sm font-bold' : ''
                    }`}
                  >
                    <div className="text-[10px] uppercase opacity-75">{weekday}</div>
                    <div className="text-sm font-bold leading-tight">{Number(dNum)}</div>
                    <div className="text-[9px] uppercase opacity-70">{monthShort}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main Split: Slots List + Booking Form / Price Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-3xl font-semibold text-forest">
                Slots for {formatReadableDate(date)}
              </h2>
              <span className="text-xs font-medium text-ink/65">
                {totalGuests} guest{totalGuests !== 1 ? 's' : ''} requested
              </span>
            </div>

            {availability?.isDemoPricing && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-gold/15 border border-gold/40 text-xs text-earth-dark">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-gold-dark" />
                <span>
                  <strong>Sample Demo Pricing:</strong> Rates shown below are placeholders until the
                  stay owner configures official pricing from the Admin Panel.
                </span>
              </div>
            )}

            {loading ? (
              <div className="bg-white rounded-2xl border border-beige p-12 text-center">
                <Loader2 className="w-7 h-7 animate-spin text-forest mx-auto mb-2" />
                <p className="text-sm text-ink/70">Checking live availability...</p>
              </div>
            ) : error ? (
              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 flex items-start gap-3 text-rose-800">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-sm">Could not load availability</p>
                  <p className="text-xs mt-1">{error}</p>
                </div>
              </div>
            ) : displayedSlots.length === 0 ? (
              <div className="bg-white rounded-2xl border border-beige p-10 text-center text-ink/65">
                <p className="font-serif text-2xl text-forest">No slots match this filter</p>
                <p className="text-sm mt-1">Try switching booking model or choosing another date.</p>
              </div>
            ) : (
              displayedSlots.map((slot) => {
                const meta = SLOT_STATUS_META[slot.status] || SLOT_STATUS_META.CLOSED;
                const isSelected = selectedSlot?.slotId === slot.slotId;

                return (
                  <div
                    key={slot.slotId}
                    className={`bg-white rounded-2xl border p-5 transition-all shadow-card ${
                      isSelected
                        ? 'border-forest ring-2 ring-forest/20'
                        : 'border-beige hover:border-beige-dark'
                    } ${!slot.isBookable ? 'opacity-75' : ''}`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cream border border-beige text-earth">
                            {BOOKING_MODEL_LABEL[slot.bookingModel]}
                          </span>
                          <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${meta.badge}`}>
                            {meta.label}
                          </span>
                          {slot.isHoliday && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                              Holiday Rate
                            </span>
                          )}
                        </div>
                        <h3 className="font-serif text-2xl font-semibold text-forest">{slot.name}</h3>
                        <p className="text-xs text-ink/70 leading-relaxed">{slot.description}</p>
                        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-ink/75 font-medium">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-gold-dark" />
                            {formatTime12(slot.startTime)} – {formatTime12(slot.endTime)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-gold-dark" />
                            {slot.remainingCapacity} / {slot.maxGuests} spots left
                          </span>
                        </div>
                        {!slot.isBookable && slot.unavailableReason && (
                          <p className="text-xs text-rose-700 font-medium pt-1">
                            {slot.unavailableReason}
                          </p>
                        )}
                      </div>

                      <div className="sm:text-right shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-beige">
                        <div>
                          <div className="text-[10px] uppercase tracking-wider text-ink/55">
                            {slot.pricing.rateLabel}
                          </div>
                          <div className="text-2xl font-bold text-forest">
                            {formatINR(slot.pricing.totalAmount)}
                          </div>
                          <div className="text-[11px] text-ink/60">
                            Advance: {formatINR(slot.pricing.advanceAmount)}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!slot.isBookable}
                          onClick={() => {
                            setSelectedSlot(slot);
                            setSubmitError('');
                          }}
                          className={`px-5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                            !slot.isBookable
                              ? 'bg-stone-200 text-stone-500 cursor-not-allowed'
                              : isSelected
                                ? 'bg-gold text-forest-dark font-bold shadow-sm'
                                : 'bg-forest text-cream hover:bg-forest-light'
                          }`}
                        >
                          {!slot.isBookable ? 'Unavailable' : isSelected ? 'Selected' : 'Select Slot'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Right Column: Price Summary & Guest Details Form */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-2xl border border-beige shadow-soft p-6 sticky top-24">
              {!selectedSlot ? (
                <div className="text-center py-10 text-ink/65">
                  <Calendar className="w-10 h-10 mx-auto text-forest/30 mb-3" />
                  <h3 className="font-serif text-2xl font-semibold text-forest">
                    Select an Available Slot
                  </h3>
                  <p className="text-xs mt-2 max-w-xs mx-auto leading-relaxed">
                    Choose a time session, full-day escape, or overnight stay on the left to view
                    the complete price breakdown and enter your guest details.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleBookingSubmit} className="space-y-5">
                  <div className="pb-4 border-b border-beige">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-dark">
                      Booking Summary
                    </span>
                    <h3 className="font-serif text-2xl font-semibold text-forest mt-0.5">
                      {selectedSlot.name}
                    </h3>
                    <p className="text-xs text-ink/70 mt-1">
                      {formatReadableDate(date)} • {formatTime12(selectedSlot.startTime)} –{' '}
                      {formatTime12(selectedSlot.endTime)} • {adults} Adult(s)
                      {children > 0 ? `, ${children} Child(ren)` : ''}
                    </p>
                  </div>

                  {/* Price Breakdown */}
                  <div className="bg-cream rounded-xl p-4 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-ink/75">
                        Base Amount ({selectedSlot.pricing.rateLabel})
                      </span>
                      <span className="font-semibold">{formatINR(selectedSlot.pricing.baseAmount)}</span>
                    </div>
                    {selectedSlot.pricing.guestChargeAmount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-ink/75">
                          Extra Guest Charges ({selectedSlot.pricing.extraAdults}A, {selectedSlot.pricing.extraChildren}C)
                        </span>
                        <span className="font-semibold">
                          {formatINR(selectedSlot.pricing.guestChargeAmount)}
                        </span>
                      </div>
                    )}
                    {selectedSlot.pricing.additionalCharges > 0 && (
                      <div className="flex justify-between">
                        <span className="text-ink/75">Additional Charges</span>
                        <span className="font-semibold">
                          {formatINR(selectedSlot.pricing.additionalCharges)}
                        </span>
                      </div>
                    )}
                    {selectedSlot.pricing.discountAmount > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>Discounts Applied</span>
                        <span className="font-semibold">
                          −{formatINR(selectedSlot.pricing.discountAmount)}
                        </span>
                      </div>
                    )}
                    {selectedSlot.pricing.taxAmount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-ink/75">Taxes ({selectedSlot.pricing.taxPercentage}%)</span>
                        <span className="font-semibold">{formatINR(selectedSlot.pricing.taxAmount)}</span>
                      </div>
                    )}
                    <div className="pt-2 border-t border-beige-dark flex justify-between text-sm font-bold text-forest">
                      <span>Total Amount</span>
                      <span>{formatINR(selectedSlot.pricing.totalAmount)}</span>
                    </div>
                    <div className="flex justify-between text-xs text-earth font-semibold">
                      <span>Advance Payable Now</span>
                      <span>{formatINR(selectedSlot.pricing.advanceAmount)}</span>
                    </div>
                    <div className="flex justify-between text-[11px] text-ink/60">
                      <span>Remaining Balance at Stay</span>
                      <span>{formatINR(selectedSlot.pricing.remainingAmount)}</span>
                    </div>
                  </div>

                  {/* Guest Form */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-forest">
                      Guest Details
                    </h4>
                    <input
                      type="text"
                      required
                      placeholder="Full Name *"
                      value={form.customerName}
                      onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-xl bg-cream border border-beige-dark text-sm focus:outline-none focus:border-forest"
                    />
                    <input
                      type="email"
                      required
                      placeholder="Email Address *"
                      value={form.customerEmail}
                      onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-xl bg-cream border border-beige-dark text-sm focus:outline-none focus:border-forest"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="Mobile Number *"
                      value={form.customerPhone}
                      onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                      className="w-full h-11 px-3.5 rounded-xl bg-cream border border-beige-dark text-sm focus:outline-none focus:border-forest"
                    />
                    {selectedSlot.bookingModel === 'OVERNIGHT' && (
                      <div>
                        <label className="text-[11px] text-earth font-semibold block mb-1">
                          Check-out Date (optional)
                        </label>
                        <input
                          type="date"
                          min={date}
                          value={checkOutDate}
                          onChange={(e) => setCheckOutDate(e.target.value)}
                          className="w-full h-11 px-3.5 rounded-xl bg-cream border border-beige-dark text-sm focus:outline-none focus:border-forest"
                        />
                      </div>
                    )}
                    <textarea
                      rows={2}
                      placeholder="Special Requests (optional)"
                      value={form.specialRequests}
                      onChange={(e) => setForm({ ...form, specialRequests: e.target.value })}
                      className="w-full p-3.5 rounded-xl bg-cream border border-beige-dark text-sm focus:outline-none focus:border-forest"
                    />
                  </div>

                  {submitError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  {selectedDateError && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                      <span>{selectedDateError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || Boolean(selectedDateError)}
                    className="w-full h-12 rounded-xl bg-forest hover:bg-forest-light text-cream font-semibold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Reserving Slot...
                      </>
                    ) : (
                      <>
                        Proceed to Demo Payment
                        <ArrowRight className="w-4 h-4 text-gold-light" />
                      </>
                    )}
                  </button>

                  <p className="flex items-center justify-center gap-1.5 text-[11px] text-ink/60">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                    Slot held temporarily while you complete payment.
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
