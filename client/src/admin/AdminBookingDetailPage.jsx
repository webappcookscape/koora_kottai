import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Mail, Loader2, CheckCircle2, XCircle, Ban, Flag } from 'lucide-react';
import { adminApi, getErrorMessage } from '../services/api';
import { formatINR, formatReadableDate, formatTime12, BOOKING_STATUS_BADGE, PAYMENT_STATUS_BADGE } from '../utils/format';

export default function AdminBookingDetailPage() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [remarks, setRemarks] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminApi.get(`/bookings/${id}`);
      setBooking(data.data);
      setRemarks(data.data.adminRemarks || '');
    } catch (e) {
      setErr(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (status) => {
    if (['CANCELLED', 'REJECTED'].includes(status) && !window.confirm(`Mark this booking as ${status}?`)) {
      return;
    }
    setBusy(true);
    setMsg('');
    setErr('');
    try {
      const { data } = await adminApi.patch(`/bookings/${id}/status`, {
        status,
        adminRemarks: remarks,
        notifyCustomer: true,
      });
      setMsg(data.message);
      await load();
    } catch (e) {
      setErr(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const resendEmail = async () => {
    setBusy(true);
    setMsg('');
    setErr('');
    try {
      const { data } = await adminApi.post(`/bookings/${id}/resend-email`);
      setMsg(data.message);
      await load();
    } catch (e) {
      setErr(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center">
        <Loader2 className="w-7 h-7 animate-spin text-forest mx-auto" />
      </div>
    );
  }

  if (!booking) return <div className="text-rose-700">{err || 'Booking not found.'}</div>;

  return (
    <div className="space-y-6">
      <Link to="/admin/bookings" className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:underline">
        <ArrowLeft className="w-4 h-4" />
        Back to Bookings
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-4xl font-semibold text-forest">{booking.reference}</h1>
          <div className="flex gap-2 mt-1">
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${BOOKING_STATUS_BADGE[booking.status] || ''}`}>
              {booking.status}
            </span>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${PAYMENT_STATUS_BADGE[booking.paymentStatus] || ''}`}>
              Payment: {booking.paymentStatus}
            </span>
          </div>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={resendEmail}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-forest text-forest text-xs font-semibold hover:bg-forest/5"
        >
          <Mail className="w-4 h-4" />
          Resend Confirmation Email
        </button>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">{err}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Customer & Slot */}
          <div className="bg-white rounded-2xl border border-beige p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-earth mb-2">Customer</h3>
              <p className="font-semibold text-ink">{booking.customer?.fullName}</p>
              <p className="text-xs text-ink/70">{booking.customer?.email}</p>
              <p className="text-xs text-ink/70">{booking.customer?.phone}</p>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-earth mb-2">Reservation</h3>
              <p className="font-semibold text-ink">{booking.slot?.name}</p>
              <p className="text-xs text-ink/70">
                {formatReadableDate(booking.bookingDate)} ({formatTime12(booking.startTime)} – {formatTime12(booking.endTime)})
              </p>
              <p className="text-xs text-ink/70">
                {booking.adults} Adult(s), {booking.children} Child(ren)
              </p>
            </div>
            {booking.specialRequests && (
              <div className="sm:col-span-2 pt-3 border-t border-beige">
                <h3 className="text-xs font-bold uppercase tracking-wider text-earth mb-1">Special Requests</h3>
                <p className="text-sm text-ink/80">{booking.specialRequests}</p>
              </div>
            )}
          </div>

          {/* Actions & Remarks */}
          <div className="bg-white rounded-2xl border border-beige p-6 space-y-4">
            <h3 className="font-serif text-2xl font-semibold text-forest">Admin Actions & Remarks</h3>
            <textarea
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Internal admin remarks..."
              className="w-full p-3 rounded-xl bg-cream border border-beige-dark text-sm"
            />
            <div className="flex flex-wrap gap-2.5">
              <button disabled={busy} onClick={() => updateStatus('CONFIRMED')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5" /> Confirm
              </button>
              <button disabled={busy} onClick={() => updateStatus('COMPLETED')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-forest text-cream text-xs font-semibold hover:bg-forest-light">
                <Flag className="w-3.5 h-3.5" /> Mark Completed
              </button>
              <button disabled={busy} onClick={() => updateStatus('REJECTED')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700">
                <XCircle className="w-3.5 h-3.5" /> Reject
              </button>
              <button disabled={busy} onClick={() => updateStatus('CANCELLED')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-700 text-white text-xs font-semibold hover:bg-stone-800">
                <Ban className="w-3.5 h-3.5" /> Cancel
              </button>
            </div>
          </div>

          {/* Audit Log */}
          <div className="bg-white rounded-2xl border border-beige p-6">
            <h3 className="font-serif text-2xl font-semibold text-forest mb-3">Booking Audit Trail</h3>
            {booking.auditLogs?.length === 0 ? (
              <p className="text-xs text-ink/50">No admin actions logged yet.</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {booking.auditLogs.map((log) => (
                  <li key={log.id} className="p-2.5 rounded-lg bg-cream flex justify-between gap-2">
                    <span>
                      <strong>{log.action}</strong> by {log.admin?.name || 'System'}
                    </span>
                    <span className="text-ink/55">{new Date(log.createdAt).toLocaleString('en-IN')}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Right: Pricing & Payments */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-beige p-6 space-y-2 text-sm">
            <h3 className="font-serif text-2xl font-semibold text-forest mb-2">Price Summary</h3>
            <div className="flex justify-between"><span className="text-ink/70">Base</span><span>{formatINR(booking.baseAmount)}</span></div>
            <div className="flex justify-between"><span className="text-ink/70">Extra Guests</span><span>{formatINR(booking.guestChargeAmount)}</span></div>
            <div className="flex justify-between"><span className="text-ink/70">Additional</span><span>{formatINR(booking.additionalCharges)}</span></div>
            <div className="flex justify-between"><span className="text-ink/70">Discount</span><span>−{formatINR(booking.discountAmount)}</span></div>
            <div className="flex justify-between"><span className="text-ink/70">Tax</span><span>{formatINR(booking.taxAmount)}</span></div>
            <div className="flex justify-between pt-2 border-t border-beige font-bold text-forest">
              <span>Total</span><span>{formatINR(booking.totalAmount)}</span>
            </div>
            <div className="flex justify-between text-xs"><span className="text-ink/60">Advance</span><span>{formatINR(booking.advanceAmount)}</span></div>
            <div className="flex justify-between text-xs"><span className="text-ink/60">Remaining</span><span>{formatINR(booking.remainingAmount)}</span></div>
          </div>

          <div className="bg-white rounded-2xl border border-beige p-6 space-y-3">
            <h3 className="font-serif text-2xl font-semibold text-forest">Transactions</h3>
            {booking.payments?.length === 0 ? (
              <p className="text-xs text-ink/50">No payment attempts yet.</p>
            ) : (
              booking.payments.map((p) => (
                <div key={p.id} className="p-3 rounded-xl bg-cream text-xs space-y-1">
                  <div className="flex justify-between font-semibold">
                    <span className="font-mono">{p.paymentReference}</span>
                    <span>{formatINR(p.amount)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-ink/60">{p.mode} • {p.paymentMethod}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${PAYMENT_STATUS_BADGE[p.status] || ''}`}>
                      {p.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
