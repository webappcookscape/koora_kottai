import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { adminApi, getErrorMessage } from '../services/api';

export default function AdminPricingPage() {
  const [rules, setRules] = useState([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [form, setForm] = useState({
    name: '',
    description: '',
    ruleType: 'DISCOUNT',
    isPercentage: true,
    amount: 10,
    isActive: true,
  });

  const load = async () => {
    const { data } = await adminApi.get('/pricing-rules');
    setRules(data.data || []);
  };

  useEffect(() => { load().catch((e) => setErr(getErrorMessage(e))); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setMsg(''); setErr('');
    try {
      await adminApi.post('/pricing-rules', { ...form, amount: Number(form.amount) });
      setMsg('Pricing rule created.');
      setForm({ ...form, name: '', description: '' });
      await load();
    } catch (e2) { setErr(getErrorMessage(e2)); }
  };

  const toggleRule = async (r) => {
    await adminApi.put(`/pricing-rules/${r.id}`, { isActive: !r.isActive });
    await load();
  };

  const removeRule = async (id) => {
    if (!window.confirm('Delete this pricing rule?')) return;
    await adminApi.delete(`/pricing-rules/${id}`);
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-forest">Pricing Rules</h1>
        <p className="text-xs text-ink/65">Configure weekend adjustments, holiday pricing, discounts, and extra charges.</p>
      </div>
      {msg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-rose-50 text-rose-800 text-xs">{err}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-3">
          {rules.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl border border-beige p-5 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-cream border border-beige">{r.ruleType}</span>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${r.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-600'}`}>
                    {r.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <h3 className="font-serif text-xl font-semibold text-forest mt-1">{r.name}</h3>
                <p className="text-xs text-ink/70">{r.isPercentage ? `${r.amount}%` : `₹${r.amount}`} {r.description && `• ${r.description}`}</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => toggleRule(r)} className="px-3 py-1.5 rounded-lg bg-cream text-xs font-semibold">
                  {r.isActive ? 'Disable' : 'Enable'}
                </button>
                <button onClick={() => removeRule(r.id)} className="p-2 rounded-lg text-rose-600 hover:bg-rose-50">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleCreate} className="lg:col-span-5 bg-white rounded-2xl border border-beige p-5 space-y-3 h-fit">
          <h2 className="font-serif text-2xl font-semibold text-forest flex items-center gap-1.5">
            <Plus className="w-5 h-5" /> New Rule
          </h2>
          <input required placeholder="Rule Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs" />
          <input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs" />
          <select value={form.ruleType} onChange={(e) => setForm({ ...form, ruleType: e.target.value })} className="w-full h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs">
            <option value="DISCOUNT">Discount</option>
            <option value="EXTRA_CHARGE">Extra Charge</option>
            <option value="WEEKEND">Weekend Adjustment</option>
            <option value="WEEKDAY">Weekday Adjustment</option>
            <option value="HOLIDAY">Holiday Rate</option>
            <option value="SPECIAL_EVENT">Special Event</option>
          </select>
          <div className="flex gap-2 items-center">
            <input type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="flex-1 h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs" />
            <label className="text-xs flex items-center gap-1.5">
              <input type="checkbox" checked={form.isPercentage} onChange={(e) => setForm({ ...form, isPercentage: e.target.checked })} />
              Percentage (%)
            </label>
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-forest text-cream text-xs font-semibold">
            Save Pricing Rule
          </button>
        </form>
      </div>
    </div>
  );
}
