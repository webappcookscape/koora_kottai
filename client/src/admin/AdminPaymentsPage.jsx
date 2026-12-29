import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { adminApi } from '../services/api';
import { formatINR, PAYMENT_STATUS_BADGE } from '../utils/format';

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [status, setStatus] = useState('ALL');
  const [mode, setMode] = useState('DEMO');

  useEffect(() => {
    adminApi.get('/payments', { params: { status } }).then((r) => {
      setPayments(r.data.data.payments || []);
      setMode(r.data.data.paymentMode || 'DEMO');
    });
  }, [status]);

  const exportCsv = async () => {
    const res = await adminApi.get('/payments/export/csv', { responseType: 'blob' });
    const url = URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'koorakottai-payments.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-forest">Payments</h1>
          <p className="text-xs text-amber-800 font-semibold mt-0.5">Active Mode: {mode} PAYMENT MODE (No real transactions processed)</p>
        </div>
        <div className="flex gap-2">
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-9 px-3 rounded-xl bg-white border border-beige-dark text-xs">
            <option value="ALL">All Statuses</option>
            <option value="SUCCESSFUL">Successful</option>
            <option value="PENDING">Pending</option>
            <option value="FAILED">Failed</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="REFUNDED">Refunded</option>
          </select>
          <button onClick={exportCsv} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-forest text-forest text-xs font-semibold">
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-beige shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-cream text-[11px] uppercase tracking-wider text-earth">
            <tr>
              <th className="text-left px-4 py-3">Payment Ref</th>
              <th className="text-left px-4 py-3">Booking</th>
              <th className="text-left px-4 py-3">Customer</th>
              <th className="text-left px-4 py-3">Method</th>
              <th className="text-right px-4 py-3">Amount</th>
              <th className="text-left px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-beige/70">
            {payments.length === 0 ? (
              <tr><td colSpan={6} className="py-10 text-center text-xs text-ink/50">No payment transactions recorded yet.</td></tr>
            ) : payments.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-mono text-xs">{p.paymentReference}</td>
                <td className="px-4 py-3 font-mono text-xs text-forest">{p.booking?.reference}</td>
                <td className="px-4 py-3 text-xs">{p.booking?.customer?.fullName}</td>
                <td className="px-4 py-3 text-xs text-ink/70">{p.mode} • {p.paymentMethod}</td>
                <td className="px-4 py-3 text-right font-semibold">{formatINR(p.amount)}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${PAYMENT_STATUS_BADGE[p.status] || ''}`}>
                    {p.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
