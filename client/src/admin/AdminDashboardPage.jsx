import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  XCircle,
  CreditCard,
  IndianRupee,
  Clock,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { adminApi, getErrorMessage } from '../services/api';
import { formatINR, formatReadableDate, BOOKING_STATUS_BADGE, PAYMENT_STATUS_BADGE } from '../utils/format';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi
      .get('/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="py-20 text-center">
        <Loader2 className="w-7 h-7 animate-spin text-forest mx-auto" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-2">
        <AlertCircle className="w-4 h-4" />
        {error || 'Unable to load dashboard.'}
      </div>
    );
  }

  const c = data.cards;
  const kpis = [
    { label: 'Total Bookings', value: c.totalBookings, icon: CalendarCheck, color: 'text-forest bg-forest/10' },
    { label: "Today's Bookings", value: c.todayBookings, icon: Clock, color: 'text-earth bg-earth/10' },
    { label: 'Upcoming Bookings', value: c.upcomingBookings, icon: CalendarClock, color: 'text-sky-700 bg-sky-100' },
    { label: 'Completed', value: c.completedBookings, icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-100' },
    { label: 'Cancelled', value: c.cancelledBookings, icon: XCircle, color: 'text-rose-700 bg-rose-100' },
    { label: 'Pending Payments', value: c.pendingPayments, icon: CreditCard, color: 'text-amber-700 bg-amber-100' },
    { label: 'Total Revenue', value: formatINR(c.totalRevenue), icon: IndianRupee, color: 'text-emerald-800 bg-emerald-100' },
    { label: 'Available Slots Today', value: c.availableSlotsToday, icon: CalendarCheck, color: 'text-gold-dark bg-gold/20' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-forest">
            Dashboard Overview
          </h1>
          <p className="text-xs text-ink/65">
            Live metrics from PostgreSQL • SMTP Email: {data.smtpConfigured ? 'Configured' : 'Not configured (logging mode)'}
          </p>
        </div>
        <Link
          to="/admin/availability"
          className="px-4 py-2 rounded-xl bg-forest text-cream text-xs font-semibold hover:bg-forest-light"
        >
          Manage Slot Availability
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="bg-white rounded-2xl border border-beige p-5 shadow-sm">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${k.color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink/60">{k.label}</p>
              <p className="text-2xl font-bold text-ink mt-1">{k.value}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-beige p-5 shadow-sm">
          <h2 className="font-serif text-2xl font-semibold text-forest mb-4">Booking Statistics</h2>
          <div className="h-60">
            {data.charts.dailySeries.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-ink/50">
                No booking data yet in this date range.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.charts.dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8DFCC" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="confirmed" fill="#1F3D2B" radius={[4, 4, 0, 0]} name="Confirmed" />
                  <Bar dataKey="bookings" fill="#C9A45C" radius={[4, 4, 0, 0]} name="Total" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-beige p-5 shadow-sm">
          <h2 className="font-serif text-2xl font-semibold text-forest mb-4">Revenue Trend (INR)</h2>
          <div className="h-60">
            {data.charts.dailySeries.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-ink/50">
                No revenue transactions recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.charts.dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8DFCC" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="revenue" stroke="#1F3D2B" strokeWidth={2.5} dot={{ r: 3 }} name="Revenue" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Recent Bookings Table */}
      <div className="bg-white rounded-2xl border border-beige shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-beige flex items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold text-forest">Recent Bookings</h2>
          <Link to="/admin/bookings" className="text-xs font-semibold text-forest hover:underline">
            View All →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-cream text-[11px] uppercase tracking-wider text-earth">
              <tr>
                <th className="text-left px-5 py-3">Ref</th>
                <th className="text-left px-5 py-3">Customer</th>
                <th className="text-left px-5 py-3">Date & Slot</th>
                <th className="text-right px-5 py-3">Amount</th>
                <th className="text-left px-5 py-3">Payment</th>
                <th className="text-left px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige/70">
              {data.recentBookings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-xs text-ink/50">
                    No bookings created yet. Test the customer booking flow to see live entries here.
                  </td>
                </tr>
              ) : (
                data.recentBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-cream/50">
                    <td className="px-5 py-3 font-mono text-xs font-semibold">
                      <Link to={`/admin/bookings/${b.id}`} className="text-forest hover:underline">
                        {b.reference}
                      </Link>
                    </td>
                    <td className="px-5 py-3">{b.customer?.fullName}</td>
                    <td className="px-5 py-3 text-xs text-ink/75">
                      {formatReadableDate(b.bookingDate)} • {b.slot?.name}
                    </td>
                    <td className="px-5 py-3 text-right font-semibold">{formatINR(b.totalAmount)}</td>
                    <td className="px-5 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${PAYMENT_STATUS_BADGE[b.paymentStatus] || ''}`}>
                        {b.paymentStatus}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${BOOKING_STATUS_BADGE[b.status] || ''}`}>
                        {b.status}
                      </span>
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
