import { useEffect, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { adminApi } from '../services/api';
import { formatINR } from '../utils/format';

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      adminApi.get('/customers', { params: { search } }).then((r) => setCustomers(r.data.data || []));
    }, 200);
    return () => clearTimeout(t);
  }, [search]);

  const exportCsv = async () => {
    const res = await adminApi.get('/customers/export/csv', { responseType: 'blob' });
    const url = URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'koorakottai-customers.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-forest">Customers</h1>
        <button onClick={exportCsv} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-forest text-forest text-xs font-semibold">
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-ink/40 absolute left-3 top-3" />
        <input placeholder="Search customers..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full h-10 pl-9 pr-3 rounded-xl bg-white border border-beige-dark text-xs" />
      </div>

      <div className="bg-white rounded-2xl border border-beige shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-cream text-[11px] uppercase tracking-wider text-earth">
            <tr>
              <th className="text-left px-5 py-3">Name</th>
              <th className="text-left px-5 py-3">Email</th>
              <th className="text-left px-5 py-3">Phone</th>
              <th className="text-center px-5 py-3">Bookings</th>
              <th className="text-right px-5 py-3">Total Spent</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-beige/70">
            {customers.length === 0 ? (
              <tr><td colSpan={5} className="py-10 text-center text-xs text-ink/50">No customers yet.</td></tr>
            ) : customers.map((c) => (
              <tr key={c.id}>
                <td className="px-5 py-3 font-medium">{c.fullName}</td>
                <td className="px-5 py-3 text-xs text-ink/75">{c.email}</td>
                <td className="px-5 py-3 text-xs text-ink/75">{c.phone}</td>
                <td className="px-5 py-3 text-center">{c.bookingCount}</td>
                <td className="px-5 py-3 text-right font-semibold">{formatINR(c.totalSpent)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
