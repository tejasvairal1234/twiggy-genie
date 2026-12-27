import { Lock, Mail, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '../components/Logo.jsx';
import { apiRequest } from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useCartStore } from '../store/useCartStore.js';
import { useToastStore } from '../store/useToastStore.js';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const setAuth = useAuthStore((s) => s.setAuth);
  const fetchCart = useCartStore((s) => s.fetchCart);
  const addToast = useToastStore((s) => s.addToast);
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      setAuth(data);
      await fetchCart();
      addToast({
        title: `Welcome back, ${data.user.name.split(' ')[0]}!`,
        message: 'Your personalized Genie preferences are active.',
        type: 'success',
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      addToast({ title: 'Login failed', message: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setEmail('demo@twiggygenie.ai');
    setPassword('GenieDemo123!');
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="neu-card w-full max-w-md rounded-3xl p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <Logo />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#1C1917] pt-2">
            Sign in to Twiggy Genie
          </h1>
          <p className="text-sm text-[#57534E]">Your AI-powered dining concierge awaits.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-1.5">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[#78716C]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#E7D8C5] bg-white py-2.5 pl-10 pr-4 text-sm text-[#1C1917] outline-none focus:border-[#FF6B35]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#78716C]" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#E7D8C5] bg-white py-2.5 pl-10 pr-4 text-sm text-[#1C1917] outline-none focus:border-[#FF6B35]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-[#FF6B35] py-3 text-sm font-bold text-white shadow-lg shadow-[#FF6B35]/25 transition hover:bg-[#EA580C] disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <button
          type="button"
          onClick={fillDemo}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#E7D8C5] bg-[#FFF8F0] py-2.5 text-xs font-semibold text-[#EA580C] hover:border-[#FF6B35]/50 transition"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Use Seeded Demo Account (demo@twiggygenie.ai)
        </button>

        <p className="text-center text-xs text-[#57534E]">
          New to Twiggy Genie?{' '}
          <Link to="/signup" className="font-semibold text-[#FF6B35] hover:text-[#EA580C]">
            Create account
          </Link>
        </p>
      </div>
    </div>
  );
}
