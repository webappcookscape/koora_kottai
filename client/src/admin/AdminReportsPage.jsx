import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { adminApi } from '../services/api';
import { formatINR } from '../utils/format';

export default function AdminReportsPage() {
  const [data, setData] = useState(null);

  useEffect(() => {
    adminApi.get('/reports').then((r) => setData(r.data.data));
  }, []);

  if (!data) return <div className="py-12 text-center"><Loader2 className="w-6 h-6 animate-spin text-forest mx-auto" /></div>;

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-forest">Reports, Emails & Activity Logs</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-beige p-5">
          <h2 className="font-serif text-2xl font-semibold text-forest mb-3">Bookings by Status</h2>
          <ul className="space-y-2 text-xs">
            {data.bookingsByStatus.map((b) => (
              <li key={b.status} className="flex justify-between p-2 rounded-lg bg-cream">
                <span className="font-semibold">{b.status}</span>
                <span>{b.count}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-white rounded-2xl border border-beige p-5">
          <h2 className="font-serif text-2xl font-semibold text-forest mb-3">Payments by Status</h2>
          <ul className="space-y-2 text-xs">
            {data.paymentsByStatus.map((p) => (
              <li key={p.status} className="flex justify-between p-2 rounded-lg bg-cream">
                <span className="font-semibold">{p.status} ({p.count})</span>
                <span>{formatINR(p.total)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-beige p-5">
        <h2 className="font-serif text-2xl font-semibold text-forest mb-3">Recent Email Delivery Logs</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-cream uppercase text-earth">
              <tr>
                <th className="text-left px-3 py-2">Type</th>
                <th className="text-left px-3 py-2">Recipient</th>
                <th className="text-left px-3 py-2">Subject</th>
                <th className="text-left px-3 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige/70">
              {data.emails.length === 0 ? (
                <tr><td colSpan={4} className="py-6 text-center text-ink/50">No emails logged yet.</td></tr>
              ) : data.emails.map((e) => (
                <tr key={e.id}>
                  <td className="px-3 py-2 font-semibold">{e.recipientType}</td>
                  <td className="px-3 py-2">{e.recipientEmail}</td>
                  <td className="px-3 py-2">{e.subject}</td>
                  <td className="px-3 py-2 font-semibold">{e.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-beige p-5">
        <h2 className="font-serif text-2xl font-semibold text-forest mb-3">Admin Audit Trail</h2>
        <ul className="space-y-2 text-xs">
          {data.activityLogs.length === 0 ? (
            <li className="text-ink/50">No admin activity logged yet.</li>
          ) : data.activityLogs.map((l) => (
            <li key={l.id} className="p-2.5 rounded-lg bg-cream flex justify-between gap-3">
              <span><strong>{l.action}</strong> ({l.entityType}) — {l.admin?.name || 'System'}</span>
              <span className="text-ink/55">{new Date(l.createdAt).toLocaleString('en-IN')}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
