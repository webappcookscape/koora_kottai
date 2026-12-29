import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { adminApi, getErrorMessage } from '../services/api';

export default function AdminFacilitiesPage() {
  const [items, setItems] = useState([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [form, setForm] = useState({ name: '', description: '', icon: 'Sparkles', category: 'Amenity', isHighlight: false });

  const load = async () => {
    const { data } = await adminApi.get('/facilities');
    setItems(data.data || []);
  };

  useEffect(() => { load().catch((e) => setErr(getErrorMessage(e))); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setMsg(''); setErr('');
    try {
      await adminApi.post('/facilities', form);
      setMsg('Facility added.');
      setForm({ name: '', description: '', icon: 'Sparkles', category: 'Amenity', isHighlight: false });
      await load();
    } catch (e2) { setErr(getErrorMessage(e2)); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete facility?')) return;
    await adminApi.delete(`/facilities/${id}`);
    await load();
  };

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-forest">Facilities & Amenities</h1>
      {msg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-rose-50 text-rose-800 text-xs">{err}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-3">
          {items.map((f) => (
            <div key={f.id} className="bg-white rounded-2xl border border-beige p-4 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-xl font-semibold text-forest">{f.name}</h3>
                <p className="text-xs text-ink/70">{f.description}</p>
              </div>
              <button onClick={() => handleDelete(f.id)} className="p-2 rounded-lg text-rose-600 hover:bg-rose-50">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAdd} className="lg:col-span-5 bg-white rounded-2xl border border-beige p-5 space-y-3 h-fit">
          <h2 className="font-serif text-2xl font-semibold text-forest flex items-center gap-1.5">
            <Plus className="w-5 h-5" /> Add Facility
          </h2>
          <input required placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs" />
          <textarea required rows={3} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full p-3 rounded-xl bg-cream border border-beige-dark text-xs" />
          <input placeholder="Icon name (Waves, Home, Trees, Lamp...)" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} className="w-full h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs" />
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={form.isHighlight} onChange={(e) => setForm({ ...form, isHighlight: e.target.checked })} />
            Show in Homepage Highlights
          </label>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-forest text-cream text-xs font-semibold">Add Facility</button>
        </form>
      </div>
    </div>
  );
}
