import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, Download, Loader2, Eye } from 'lucide-react';
import { adminApi, getErrorMessage } from '../services/api';
import { formatINR, formatReadableDate, BOOKING_STATUS_BADGE, PAYMENT_STATUS_BADGE } from '../utils/format';

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [paymentStatus, setPaymentStatus] = useState('ALL');
  const [date, setDate] = useState('');

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await adminApi.get('/bookings', {
        params: { search, status, paymentStatus, date },
      });
      setBookings(data.data || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, status, paymentStatus, date]);

  useEffect(() => {
    const t = setTimeout(fetchBookings, 200);
    return () => clearTimeout(t);
  }, [fetchBookings]);

  const handleExportCsv = async () => {
    const res = await adminApi.get('/bookings/export/csv', { responseType: 'blob' });
    const url = URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'koorakottai-bookings.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-forest">
            Booking Management
          </h1>
          <p className="text-xs text-ink/65">Search, filter, inspect, confirm, reject, or cancel reservations.</p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-forest text-forest text-xs font-semibold hover:bg-forest/5"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-beige p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 shadow-sm">
        <div className="relative">
          <Search className="w-4 h-4 text-ink/40 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search ref, name, email, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 pl-9 pr-3 rounded-xl bg-cream border border-beige-dark text-xs focus:outline-none focus:border-forest"
          />
        </div>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs"
        >
          <option value="ALL">All Booking Statuses</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="PENDING_PAYMENT">Pending Payment</option>
          <option value="PENDING_CONFIRMATION">Pending Confirmation</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="REJECTED">Rejected</option>
          <option value="EXPIRED">Expired</option>
        </select>
        <select
          value={paymentStatus}
          onChange={(e) => setPaymentStatus(e.target.value)}
          className="h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs"
        >
          <option value="ALL">All Payment Statuses</option>
          <option value="SUCCESSFUL">Successful</option>
          <option value="PENDING">Pending</option>
          <option value="FAILED">Failed</option>
          <option value="REFUNDED">Refunded</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-800 text-xs">{error}</div>}

      <div className="bg-white rounded-2xl border border-beige shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-cream text-[11px] uppercase tracking-wider text-earth">
              <tr>
                <th className="text-left px-4 py-3">Reference</th>
                <th className="text-left px-4 py-3">Customer</th>
                <th className="text-left px-4 py-3">Date & Slot</th>
                <th className="text-center px-4 py-3">Guests</th>
                <th className="text-right px-4 py-3">Total</th>
                <th className="text-left px-4 py-3">Payment</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-right px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige/70">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-forest mx-auto" />
                  </td>
                </tr>
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-xs text-ink/50">
                    No bookings found matching your filters.
                  </td>
                </tr>
              ) : (
                bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-cream/40">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-forest">{b.reference}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{b.customer?.fullName}</p>
                      <p className="text-[11px] text-ink/55">{b.customer?.phone}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium">{formatReadableDate(b.bookingDate)}</p>
                      <p className="text-ink/60">{b.slot?.name}</p>
                    </td>
                    <td className="px-4 py-3 text-center text-xs">{b.totalGuests}</td>
                    <td className="px-4 py-3 text-right font-semibold">{formatINR(b.totalAmount)}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${PAYMENT_STATUS_BADGE[b.paymentStatus] || ''}`}>
                        {b.paymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${BOOKING_STATUS_BADGE[b.status] || ''}`}>
                        {b.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/admin/bookings/${b.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-forest/10 hover:bg-forest text-forest hover:text-cream text-xs font-semibold transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
