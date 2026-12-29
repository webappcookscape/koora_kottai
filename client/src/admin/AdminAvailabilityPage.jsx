import { useEffect, useState, useCallback } from 'react';
import { CalendarDays, Loader2, AlertTriangle, CheckCircle2, Lock, Unlock, Wrench } from 'lucide-react';
import { adminApi, getErrorMessage } from '../services/api';
import { SLOT_STATUS_META, getTodayISO, formatReadableDate, formatTime12, formatINR } from '../utils/format';

export default function AdminAvailabilityPage() {
  const [calendarDays, setCalendarDays] = useState([]);
  const [slots, setSlots] = useState([]);
  const [selectedDates, setSelectedDates] = useState([getTodayISO()]);
  const [selectedSlotIds, setSelectedSlotIds] = useState([]); // empty = all slots
  const [activeDateDetail, setActiveDateDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    status: 'CLOSED',
    reason: '',
    customMaxGuests: '',
    customPrice: '',
    isHoliday: false,
  });

  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [warningData, setWarningData] = useState(null);

  const loadCalendar = useCallback(async () => {
    setLoading(true);
    try {
      const start = getTodayISO();
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + 41);
      const end = `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')}`;
      const [calRes, slotRes] = await Promise.all([
        adminApi.get('/availability/calendar', { params: { start, end } }),
        adminApi.get('/slots'),
      ]);
      setCalendarDays(calRes.data.data.days || []);
      setSlots(slotRes.data.data || []);
    } catch (e) {
      setErr(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDateDetail = useCallback(async (d) => {
    try {
      const { data } = await adminApi.get('/availability/date', { params: { date: d } });
      setActiveDateDetail(data.data);
    } catch {
      setActiveDateDetail(null);
    }
  }, []);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  useEffect(() => {
    if (selectedDates.length === 1) loadDateDetail(selectedDates[0]);
  }, [selectedDates, loadDateDetail]);

  const toggleDate = (d) => {
    setSelectedDates((prev) =>
      prev.includes(d) ? (prev.length > 1 ? prev.filter((x) => x !== d) : prev) : [...prev, d].sort()
    );
  };

  const toggleSlotId = (id) => {
    setSelectedSlotIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const submitBulkUpdate = async (overrideStatus = null, confirmExisting = false) => {
    const statusToSet = overrideStatus || form.status;
    if (selectedDates.length === 0) {
      setErr('Please select at least one date on the calendar.');
      return;
    }

    setBusy(true);
    setMsg('');
    setErr('');
    if (!confirmExisting) setWarningData(null);

    try {
      const payload = {
        dates: selectedDates,
        slotIds: selectedSlotIds,
        status: statusToSet,
        reason: form.reason,
        isHoliday: form.isHoliday,
        confirmWithExistingBookings: confirmExisting,
      };
      if (form.customMaxGuests !== '') payload.customMaxGuests = Number(form.customMaxGuests);
      if (form.customPrice !== '') payload.customPrice = Number(form.customPrice);

      const { data } = await adminApi.post('/availability/bulk', payload);
      setMsg(data.message);
      setWarningData(null);
      await loadCalendar();
      if (selectedDates.length === 1) await loadDateDetail(selectedDates[0]);
    } catch (e) {
      if (e.response?.data?.code === 'EXISTING_BOOKINGS_WARNING') {
        setWarningData({
          status: statusToSet,
          message: e.response.data.message,
          conflicts: e.response.data.conflicts || [],
        });
      } else {
        setErr(getErrorMessage(e));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-forest">
            Availability & Slot Control
          </h1>
          <p className="text-xs text-ink/65">
            Select one or multiple dates to open, close, block for maintenance, or apply holiday pricing.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 text-[11px] font-semibold">
          {Object.entries(SLOT_STATUS_META).map(([k, v]) => (
            <span key={k} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-beige">
              <span className={`w-2.5 h-2.5 rounded-full ${v.dot}`} />
              {v.label}
            </span>
          ))}
        </div>
      </div>

      {msg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {msg}
        </div>
      )}
      {err && <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">{err}</div>}

      {/* Existing Booking Warning Dialog */}
      {warningData && (
        <div className="p-5 rounded-2xl bg-amber-50 border-2 border-amber-300 space-y-3">
          <div className="flex items-start gap-2.5 text-amber-900">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-sm">Warning: Existing Bookings Found</p>
              <p className="text-xs mt-1">{warningData.message}</p>
            </div>
          </div>
          <ul className="text-xs space-y-1 bg-white/80 rounded-xl p-3 border border-amber-200">
            {warningData.conflicts.map((c) => (
              <li key={c.id}>
                <strong>{c.reference}</strong> — {c.date} ({c.slotName}) — {c.customerName} [{c.status}]
              </li>
            ))}
          </ul>
          <div className="flex gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => submitBulkUpdate(warningData.status, true)}
              className="px-4 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold"
            >
              Confirm Close Anyway (Keep Bookings)
            </button>
            <button
              type="button"
              onClick={() => setWarningData(null)}
              className="px-4 py-2 rounded-xl border border-stone-300 bg-white text-xs font-semibold"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Calendar Grid */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-beige p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-semibold text-forest flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-gold-dark" />
              Next 6 Weeks (Multi-Select)
            </h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSelectedDates(calendarDays.slice(0, 7).map((d) => d.date))}
                className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-cream hover:bg-beige"
              >
                Select 7 Days
              </button>
              <button
                type="button"
                onClick={() => setSelectedDates([getTodayISO()])}
                className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-cream hover:bg-beige"
              >
                Reset
              </button>
            </div>
          </div>

          {loading ? (
            <div className="py-16 text-center"><Loader2 className="w-6 h-6 animate-spin text-forest mx-auto" /></div>
          ) : (
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {calendarDays.map((day) => {
                const meta = SLOT_STATUS_META[day.overallStatus] || SLOT_STATUS_META.CLOSED;
                const isSelected = selectedDates.includes(day.date);
                const dNum = Number(day.date.split('-')[2]);
                const dt = new Date(
                  Number(day.date.slice(0, 4)),
                  Number(day.date.slice(5, 7)) - 1,
                  dNum
                );
                return (
                  <button
                    key={day.date}
                    type="button"
                    onClick={() => toggleDate(day.date)}
                    className={`p-2 rounded-xl border text-center transition-all ${meta.calendarCell} ${
                      isSelected ? 'ring-2 ring-forest font-bold scale-[1.03]' : ''
                    }`}
                  >
                    <div className="text-[9px] uppercase opacity-75">
                      {dt.toLocaleDateString('en-IN', { weekday: 'short' })}
                    </div>
                    <div className="text-sm font-bold">{dNum}</div>
                    <div className="text-[9px] opacity-70">
                      {dt.toLocaleDateString('en-IN', { month: 'short' })}
                    </div>
                    {day.confirmedBookingsCount > 0 && (
                      <div className="mt-0.5 text-[8px] font-bold px-1 rounded bg-white/80 text-forest">
                        {day.confirmedBookingsCount} bkg
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Single Date Slot Breakdown */}
          {selectedDates.length === 1 && activeDateDetail && (
            <div className="pt-4 border-t border-beige space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-earth">
                Slots on {formatReadableDate(selectedDates[0])}
              </h3>
              {activeDateDetail.slots.map((s) => {
                const meta = SLOT_STATUS_META[s.status] || SLOT_STATUS_META.CLOSED;
                return (
                  <div key={s.slotId} className="p-3 rounded-xl bg-cream flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-semibold text-ink">{s.name}</p>
                      <p className="text-ink/60">
                        {formatTime12(s.startTime)} – {formatTime12(s.endTime)} • {s.occupiedGuests}/{s.maxGuests} guests • {formatINR(s.pricing.totalAmount)}
                      </p>
                      {s.overrideReason && <p className="text-[11px] text-earth italic">Note: {s.overrideReason}</p>}
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full border font-semibold ${meta.badge}`}>
                      {meta.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bulk Update Control Panel */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-beige p-5 shadow-sm space-y-4 h-fit">
          <h2 className="font-serif text-2xl font-semibold text-forest">
            Update Availability ({selectedDates.length} date{selectedDates.length !== 1 ? 's' : ''})
          </h2>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-earth mb-2">
              Target Slots (leave unchecked for ALL slots)
            </p>
            <div className="space-y-1.5">
              {slots.map((slot) => (
                <label key={slot.id} className="flex items-center gap-2 text-xs p-2 rounded-lg bg-cream cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedSlotIds.includes(slot.id)}
                    onChange={() => toggleSlotId(slot.id)}
                    className="rounded border-beige-dark text-forest focus:ring-forest"
                  />
                  <span className="font-medium">{slot.name}</span>
                  <span className="text-ink/50 ml-auto">
                    {formatTime12(slot.startTime)} – {formatTime12(slot.endTime)}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold uppercase text-earth block mb-1">
                Custom Capacity
              </label>
              <input
                type="number"
                min={1}
                placeholder="Optional"
                value={form.customMaxGuests}
                onChange={(e) => setForm({ ...form, customMaxGuests: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase text-earth block mb-1">
                Custom Price (₹)
              </label>
              <input
                type="number"
                min={0}
                placeholder="Optional"
                value={form.customPrice}
                onChange={(e) => setForm({ ...form, customPrice: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold uppercase text-earth block mb-1">
              Reason / Note (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g., Private event, Pool maintenance, Holiday"
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              className="w-full h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={form.isHoliday}
              onChange={(e) => setForm({ ...form, isHoliday: e.target.checked })}
              className="rounded border-beige-dark text-forest"
            />
            Mark as Special Holiday (applies holiday pricing)
          </label>

          <div className="grid grid-cols-1 gap-2.5 pt-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => submitBulkUpdate('AVAILABLE')}
              className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Unlock className="w-4 h-4" />
              Open Selected Date(s) / Slot(s)
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => submitBulkUpdate('CLOSED')}
              className="w-full py-2.5 rounded-xl bg-stone-700 hover:bg-stone-800 text-white text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              Close Selected Date(s) / Slot(s)
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => submitBulkUpdate('MAINTENANCE')}
              className="w-full py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Wrench className="w-4 h-4" />
              Block for Maintenance
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
