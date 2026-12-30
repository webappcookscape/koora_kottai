import { useEffect, useState } from 'react';
import { Save, Loader2 } from 'lucide-react';
import { adminApi, getErrorMessage } from '../services/api';

export default function AdminSettingsPage() {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    adminApi
      .get('/settings')
      .then((res) => setForm(res.data.data))
      .catch((e) => setErr(getErrorMessage(e)));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setErr('');
    try {
      const { data } = await adminApi.put('/settings', {
        ...form,
        advancePaymentValue: Number(form.advancePaymentValue),
        taxPercentage: Number(form.taxPercentage),
        cleaningOrServiceFee: Number(form.cleaningOrServiceFee),
        slotHoldMinutes: Number(form.slotHoldMinutes),
      });
      setMsg(data.message);
    } catch (e2) {
      setErr(getErrorMessage(e2));
    } finally {
      setSaving(false);
    }
  };

  if (!form) return <div className="py-12 text-center"><Loader2 className="w-6 h-6 animate-spin text-forest mx-auto" /></div>;

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-forest">Stay Content & Settings</h1>
        <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-forest text-cream text-xs font-semibold hover:bg-forest-light">
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save All Changes'}
        </button>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">{err}</div>}

      <div className="bg-white rounded-2xl border border-beige p-6 space-y-4">
        <h2 className="font-serif text-2xl font-semibold text-forest">Branding & About</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input placeholder="Resort Name" value={form.resortName || ''} onChange={(e) => setForm({ ...form, resortName: e.target.value })} className="h-10 px-3 rounded-xl bg-cream border border-beige-dark text-sm" />
          <input placeholder="Tagline" value={form.tagline || ''} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className="h-10 px-3 rounded-xl bg-cream border border-beige-dark text-sm" />
        </div>
        <textarea rows={3} placeholder="About Description" value={form.aboutDescription || ''} onChange={(e) => setForm({ ...form, aboutDescription: e.target.value })} className="w-full p-3 rounded-xl bg-cream border border-beige-dark text-sm" />
      </div>

      <div className="bg-white rounded-2xl border border-beige p-6 space-y-4">
        <h2 className="font-serif text-2xl font-semibold text-forest">Contact & Owner Notifications</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input placeholder="Public Phone Number" value={form.contactPhone || ''} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} className="h-10 px-3 rounded-xl bg-cream border border-beige-dark text-sm" />
          <input placeholder="Public Email Address" value={form.contactEmail || ''} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} className="h-10 px-3 rounded-xl bg-cream border border-beige-dark text-sm" />
          <input placeholder="Owner Email (for booking alerts, hidden from public)" value={form.ownerNotificationEmail || ''} onChange={(e) => setForm({ ...form, ownerNotificationEmail: e.target.value })} className="h-10 px-3 rounded-xl bg-cream border border-beige-dark text-sm" />
          <input placeholder="WhatsApp Number (with country code)" value={form.whatsappNumber || ''} onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })} className="h-10 px-3 rounded-xl bg-cream border border-beige-dark text-sm" />
        </div>
        <textarea rows={2} placeholder="Stay Address" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full p-3 rounded-xl bg-cream border border-beige-dark text-sm" />
        <input placeholder="Google Maps Share Link (e.g. https://maps.app.goo.gl/...)" value={form.googleMapsUrl || ''} onChange={(e) => setForm({ ...form, googleMapsUrl: e.target.value })} className="w-full h-10 px-3 rounded-xl bg-cream border border-beige-dark text-sm" />
        <input placeholder="Google Maps Embed URL (optional iframe src)" value={form.googleMapsEmbedUrl || ''} onChange={(e) => setForm({ ...form, googleMapsEmbedUrl: e.target.value })} className="w-full h-10 px-3 rounded-xl bg-cream border border-beige-dark text-sm" />
      </div>

      <div className="bg-white rounded-2xl border border-beige p-6 space-y-4">
        <h2 className="font-serif text-2xl font-semibold text-forest">Booking Models & Pricing</h2>
        <div className="flex flex-wrap gap-5 text-xs font-medium">
          <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(form.enableTimeSlotBooking)} onChange={(e) => setForm({ ...form, enableTimeSlotBooking: e.target.checked })} /> Time-Slot Booking</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(form.enableFullDayBooking)} onChange={(e) => setForm({ ...form, enableFullDayBooking: e.target.checked })} /> Full-Day Booking</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(form.enableOvernightBooking)} onChange={(e) => setForm({ ...form, enableOvernightBooking: e.target.checked })} /> Overnight Booking</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(form.isDemoPricing)} onChange={(e) => setForm({ ...form, isDemoPricing: e.target.checked })} /> Show &ldquo;Demo Pricing&rdquo; Notice</label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-[11px] font-semibold text-earth">Advance Value ({form.advancePaymentType === 'FIXED' ? '₹' : '%'})</label>
            <input type="number" value={form.advancePaymentValue} onChange={(e) => setForm({ ...form, advancePaymentValue: e.target.value })} className="w-full h-10 px-3 rounded-xl bg-cream border border-beige-dark text-sm mt-1" />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-earth">Tax (%)</label>
            <input type="number" step="0.1" value={form.taxPercentage} onChange={(e) => setForm({ ...form, taxPercentage: e.target.value })} className="w-full h-10 px-3 rounded-xl bg-cream border border-beige-dark text-sm mt-1" />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-earth">Service Fee (₹)</label>
            <input type="number" value={form.cleaningOrServiceFee} onChange={(e) => setForm({ ...form, cleaningOrServiceFee: e.target.value })} className="w-full h-10 px-3 rounded-xl bg-cream border border-beige-dark text-sm mt-1" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-beige p-6 space-y-4">
        <h2 className="font-serif text-2xl font-semibold text-forest">Policies</h2>
        <textarea rows={3} placeholder="Terms and Conditions" value={form.termsAndConditions || ''} onChange={(e) => setForm({ ...form, termsAndConditions: e.target.value })} className="w-full p-3 rounded-xl bg-cream border border-beige-dark text-xs" />
        <textarea rows={3} placeholder="Cancellation Policy" value={form.cancellationPolicy || ''} onChange={(e) => setForm({ ...form, cancellationPolicy: e.target.value })} className="w-full p-3 rounded-xl bg-cream border border-beige-dark text-xs" />
        <textarea rows={3} placeholder="Privacy Policy" value={form.privacyPolicy || ''} onChange={(e) => setForm({ ...form, privacyPolicy: e.target.value })} className="w-full p-3 rounded-xl bg-cream border border-beige-dark text-xs" />
      </div>
    </form>
  );
}
