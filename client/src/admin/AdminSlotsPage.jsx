import { useEffect, useState } from 'react';
import { Plus, Trash2, Loader2 } from 'lucide-react';
import { adminApi, getErrorMessage } from '../services/api';
import { formatINR, BOOKING_MODEL_LABEL } from '../utils/format';

export default function AdminSlotsPage() {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [form, setForm] = useState({
    name: '',
    code: '',
    description: '',
    bookingModel: 'TIME_SLOT',
    startTime: '09:00',
    endTime: '13:00',
    durationMinutes: 240,
    maxGuests: 12,
    includedGuests: 4,
    basePrice: 3500,
    extraAdultPrice: 500,
    extraChildPrice: 250,
    weekendPrice: 4500,
    holidayPrice: 5000,
  });

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await adminApi.get('/slots');
      setSlots(data.data || []);
    } catch (e) {
      setErr(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setMsg(''); setErr('');
    try {
      await adminApi.post('/slots', {
        ...form,
        durationMinutes: Number(form.durationMinutes),
        maxGuests: Number(form.maxGuests),
        includedGuests: Number(form.includedGuests),
        basePrice: Number(form.basePrice),
        extraAdultPrice: Number(form.extraAdultPrice),
        extraChildPrice: Number(form.extraChildPrice),
        weekendPrice: form.weekendPrice ? Number(form.weekendPrice) : null,
        holidayPrice: form.holidayPrice ? Number(form.holidayPrice) : null,
      });
      setMsg('Booking slot created.');
      setForm({ ...form, name: '', code: '', description: '' });
      await load();
    } catch (e2) {
      setErr(getErrorMessage(e2));
    }
  };

  const toggleActive = async (slot) => {
    try {
      await adminApi.put(`/slots/${slot.id}`, { isActive: !slot.isActive });
      await load();
    } catch (e) { setErr(getErrorMessage(e)); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this slot?')) return;
    try {
      await adminApi.delete(`/slots/${id}`);
      await load();
    } catch (e) { setErr(getErrorMessage(e)); }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-forest">Booking Slots</h1>
        <p className="text-xs text-ink/65">Configure time sessions, full-day packages, overnight stays, guest limits, and rates.</p>
      </div>
      {msg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-rose-50 text-rose-800 text-xs">{err}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-3">
          {loading ? <Loader2 className="w-6 h-6 animate-spin text-forest" /> : slots.map((s) => (
            <div key={s.id} className="bg-white rounded-2xl border border-beige p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-cream border border-beige">{BOOKING_MODEL_LABEL[s.bookingModel]}</span>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${s.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-600'}`}>
                    {s.isActive ? 'Active' : 'Disabled'}
                  </span>
                </div>
                <h3 className="font-serif text-2xl font-semibold text-forest mt-1">{s.name}</h3>
                <p className="text-xs text-ink/70">
                  {s.startTime}–{s.endTime} • Max {s.maxGuests} guests ({s.includedGuests} incl.) • Base {formatINR(s.basePrice)} • Weekend {formatINR(s.weekendPrice || s.basePrice)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => toggleActive(s)} className="px-3 py-1.5 rounded-lg bg-cream hover:bg-beige text-xs font-semibold">
                  {s.isActive ? 'Disable' : 'Enable'}
                </button>
                <button onClick={() => handleDelete(s.id)} className="p-2 rounded-lg text-rose-600 hover:bg-rose-50">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleCreate} className="lg:col-span-5 bg-white rounded-2xl border border-beige p-5 space-y-3 h-fit">
          <h2 className="font-serif text-2xl font-semibold text-forest flex items-center gap-1.5">
            <Plus className="w-5 h-5" /> Add Slot
          </h2>
          <input required placeholder="Slot Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs" />
          <input required placeholder="Unique Code (e.g. SUNSET_SLOT)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="w-full h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs" />
          <select value={form.bookingModel} onChange={(e) => setForm({ ...form, bookingModel: e.target.value })} className="w-full h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs">
            <option value="TIME_SLOT">Time Session</option>
            <option value="FULL_DAY">Full Day</option>
            <option value="OVERNIGHT">Overnight</option>
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className="h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs" />
            <input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} className="h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input type="number" placeholder="Max Guests" value={form.maxGuests} onChange={(e) => setForm({ ...form, maxGuests: e.target.value })} className="h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs" />
            <input type="number" placeholder="Base Price ₹" value={form.basePrice} onChange={(e) => setForm({ ...form, basePrice: e.target.value })} className="h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input type="number" placeholder="Weekend Price ₹" value={form.weekendPrice} onChange={(e) => setForm({ ...form, weekendPrice: e.target.value })} className="h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs" />
            <input type="number" placeholder="Holiday Price ₹" value={form.holidayPrice} onChange={(e) => setForm({ ...form, holidayPrice: e.target.value })} className="h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs" />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-forest text-cream text-xs font-semibold hover:bg-forest-light">
            Create Booking Slot
          </button>
        </form>
      </div>
    </div>
  );
}
