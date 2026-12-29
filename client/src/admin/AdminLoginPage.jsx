import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Leaf, Lock, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { adminApi, getErrorMessage } from '../services/api';

export default function AdminLoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotMsg, setForgotMsg] = useState('');

  if (isAuthenticated) {
    navigate('/admin/dashboard', { replace: true });
  }

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(email.trim(), password);
      navigate('/admin/dashboard');
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setForgotMsg('');
    try {
      const { data } = await adminApi.post('/auth/forgot-password', { email: email.trim() });
      setForgotMsg(data.message);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-forest-dark flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-cream rounded-3xl shadow-2xl border border-gold/30 p-8 space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full bg-forest text-gold-light flex items-center justify-center mx-auto mb-3">
            <Leaf className="w-6 h-6" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-forest">Koorakottai Admin</h1>
          <p className="text-xs text-ink/65 mt-1">
            {forgotMode ? 'Reset Admin Password (Demo Flow)' : 'Authorized resort owners & administrators only'}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {forgotMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{forgotMsg}</span>
          </div>
        )}

        {!forgotMode ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-earth block mb-1">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@koorakottai.com"
                className="w-full h-11 px-3.5 rounded-xl bg-white border border-beige-dark text-sm focus:outline-none focus:border-forest"
              />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-earth block mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 px-3.5 rounded-xl bg-white border border-beige-dark text-sm focus:outline-none focus:border-forest"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-forest hover:bg-forest-light text-cream font-semibold text-sm flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4 text-gold-light" />}
              Sign In to Dashboard
            </button>
            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => {
                  setForgotMode(true);
                  setError('');
                }}
                className="text-forest hover:underline font-medium"
              >
                Forgot password?
              </button>
              <Link to="/" className="text-ink/60 hover:text-forest">
                ← Back to Website
              </Link>
            </div>
          </form>
        ) : (
          <form onSubmit={handleForgot} className="space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter admin email"
              className="w-full h-11 px-3.5 rounded-xl bg-white border border-beige-dark text-sm"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl bg-forest text-cream text-sm font-semibold"
            >
              {loading ? 'Processing...' : 'Request Reset Instructions'}
            </button>
            <button
              type="button"
              onClick={() => setForgotMode(false)}
              className="w-full text-xs text-forest font-medium hover:underline"
            >
              Back to Login
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
