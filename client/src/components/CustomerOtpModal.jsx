import { useState } from 'react';
import { X, User, Mail, Phone, ShieldCheck, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { useCustomerAuth } from '../context/CustomerAuthContext';

export default function CustomerOtpModal() {
  const { otpModalOpen, closeOtpModal, setSession } = useCustomerAuth();
  const [step, setStep] = useState('REQUEST'); // REQUEST | VERIFY
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [channel, setChannel] = useState('EMAIL');
  const [otp, setOtp] = useState('');
  const [identifierSent, setIdentifierSent] = useState('');
  const [demoOtp, setDemoOtp] = useState('');
  const [serverMsg, setServerMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!otpModalOpen) return null;

  const resetAndClose = () => {
    setStep('REQUEST');
    setOtp('');
    setDemoOtp('');
    setServerMsg('');
    setError('');
    closeOtpModal();
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setDemoOtp('');
    setServerMsg('');

    try {
      const target = channel === 'EMAIL' ? email.trim() : phone.trim();
      const { data } = await api.post('/auth/otp/request', {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        channel,
        identifier: target,
      });
      setIdentifierSent(data.data?.identifier || target);
      setServerMsg(data.message);
      if (data.data?.demoOtp) setDemoOtp(data.data.demoOtp);
      setStep('VERIFY');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/auth/otp/verify', {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        channel,
        identifier: identifierSent,
        otp: otp.trim(),
      });
      setSession(data.data.token, data.data.customer);
      resetAndClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-cream rounded-3xl shadow-2xl border border-beige overflow-hidden">
        <div className="bg-forest text-cream px-6 py-5 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase tracking-[0.2em] text-gold-light font-semibold">
              Guest Account
            </span>
            <h2 className="font-serif text-3xl font-semibold leading-tight">Sign In with OTP</h2>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="p-2 rounded-full hover:bg-white/10 text-cream/80"
            aria-label="Close login modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {serverMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{serverMsg}</span>
            </div>
          )}

          {demoOtp && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                Demo Mode OTP Code
              </p>
              <p className="text-2xl font-mono font-bold tracking-[0.3em] text-forest mt-1">
                {demoOtp}
              </p>
            </div>
          )}

          {step === 'REQUEST' ? (
            <form onSubmit={handleRequestOtp} className="space-y-3.5">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-earth block mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-forest/60 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full h-11 pl-10 pr-3 rounded-xl bg-white border border-beige-dark text-sm focus:outline-none focus:border-forest"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-earth block mb-1">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-forest/60 absolute left-3.5 top-3.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-11 pl-10 pr-3 rounded-xl bg-white border border-beige-dark text-sm focus:outline-none focus:border-forest"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-earth block mb-1">
                  Phone Number *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-forest/60 absolute left-3.5 top-3.5" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full h-11 pl-10 pr-3 rounded-xl bg-white border border-beige-dark text-sm focus:outline-none focus:border-forest"
                  />
                </div>
              </div>

              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-earth mb-1.5">
                  Send OTP Via
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setChannel('EMAIL')}
                    className={`py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                      channel === 'EMAIL'
                        ? 'bg-forest text-cream border-forest'
                        : 'bg-white text-ink/75 border-beige-dark'
                    }`}
                  >
                    <Mail className="w-3.5 h-3.5" /> Email OTP
                  </button>
                  <button
                    type="button"
                    onClick={() => setChannel('PHONE')}
                    className={`py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                      channel === 'PHONE'
                        ? 'bg-forest text-cream border-forest'
                        : 'bg-white text-ink/75 border-beige-dark'
                    }`}
                  >
                    <Phone className="w-3.5 h-3.5" /> Phone OTP
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl bg-forest hover:bg-forest-light text-cream text-sm font-semibold flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4 text-gold-light" />}
                Send 6-Digit OTP
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="p-3 rounded-xl bg-white border border-beige text-xs text-ink/75 space-y-0.5">
                <p><strong>{fullName}</strong></p>
                <p>{email} • {phone}</p>
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-earth block mb-1">
                  Enter 6-Digit OTP ({channel === 'EMAIL' ? 'Email' : 'Phone'})
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  inputMode="numeric"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••••"
                  className="w-full h-12 px-4 rounded-xl bg-white border border-beige-dark text-center text-xl font-mono tracking-[0.4em] focus:outline-none focus:border-forest"
                />
              </div>
              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full h-11 rounded-xl bg-forest hover:bg-forest-light text-cream text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4 text-gold-light" />}
                Verify & Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep('REQUEST');
                  setOtp('');
                  setError('');
                }}
                className="w-full text-xs font-semibold text-forest hover:underline"
              >
                Edit details or resend OTP
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
