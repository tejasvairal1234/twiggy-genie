import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from '../components/Logo.jsx';
import { apiRequest } from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useToastStore } from '../store/useToastStore.js';

const CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Pune', 'Chennai'];
const DIETS = [
  { value: 'veg', label: 'Vegetarian' },
  { value: 'jain', label: 'Jain' },
  { value: 'egg', label: 'Eggetarian' },
  { value: 'nonveg', label: 'Non-Veg' },
];
const ALLERGENS = ['peanut', 'tree_nut', 'dairy', 'gluten', 'soy', 'egg', 'shellfish'];

export function SignupPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    city: 'Bengaluru',
    address: '',
    diet: 'veg',
    allergens: [],
    defaultBudget: 500,
  });
  const [loading, setLoading] = useState(false);

  const setAuth = useAuthStore((s) => s.setAuth);
  const addToast = useToastStore((s) => s.addToast);
  const navigate = useNavigate();

  const toggleAllergen = (item) => {
    setForm((prev) => ({
      ...prev,
      allergens: prev.allergens.includes(item)
        ? prev.allergens.filter((a) => a !== item)
        : [...prev.allergens, item],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await apiRequest('/auth/signup', {
        method: 'POST',
        body: {
          ...form,
          address: form.address || `Central ${form.city}`,
        },
      });
      setAuth(data);
      addToast({
        title: 'Profile created!',
        message: 'Genie has locked in your dietary and allergen guardrails.',
        type: 'success',
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      addToast({ title: 'Signup failed', message: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="neu-card w-full max-w-2xl rounded-3xl p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <Logo />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#1C1917] pt-2">
            Create Your Genie Profile
          </h1>
          <p className="text-sm text-[#57534E]">
            Set your city, diet, and allergens once—Genie enforces them on every order.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#57534E] mb-1">Full Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Aarav Mehta"
              className="w-full rounded-xl border border-[#E7D8C5] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] outline-none focus:border-[#FF6B35]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#57534E] mb-1">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="aarav@example.com"
              className="w-full rounded-xl border border-[#E7D8C5] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] outline-none focus:border-[#FF6B35]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#57534E] mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Min 6 characters"
              className="w-full rounded-xl border border-[#E7D8C5] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] outline-none focus:border-[#FF6B35]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#57534E] mb-1">Phone</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98765 43210"
              className="w-full rounded-xl border border-[#E7D8C5] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] outline-none focus:border-[#FF6B35]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#57534E] mb-1">City</label>
            <select
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full rounded-xl border border-[#E7D8C5] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] outline-none focus:border-[#FF6B35]"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#57534E] mb-1">
              Default Budget (₹)
            </label>
            <input
              type="number"
              min={50}
              value={form.defaultBudget}
              onChange={(e) => setForm({ ...form, defaultBudget: Number(e.target.value) })}
              className="w-full rounded-xl border border-[#E7D8C5] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] outline-none focus:border-[#FF6B35]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#57534E] mb-1">
              Delivery Address
            </label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="100 Feet Road, Indiranagar"
              className="w-full rounded-xl border border-[#E7D8C5] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] outline-none focus:border-[#FF6B35]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#57534E] mb-2">
              Dietary Preference
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {DIETS.map((d) => (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => setForm({ ...form, diet: d.value })}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    form.diet === d.value
                      ? 'border-[#FF6B35] bg-[#FF6B35]/15 text-[#EA580C]'
                      : 'border-[#E7D8C5] bg-white text-[#57534E]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#57534E] mb-2">
              Allergens (Strict Fail-Closed Block)
            </label>
            <div className="flex flex-wrap gap-2">
              {ALLERGENS.map((a) => {
                const active = form.allergens.includes(a);
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => toggleAllergen(a)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'border-amber-400 bg-amber-50 text-amber-800'
                        : 'border-[#E7D8C5] bg-white text-[#57534E]'
                    }`}
                  >
                    {a}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sm:col-span-2 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-[#FF6B35] py-3 text-sm font-bold text-white shadow-lg shadow-[#FF6B35]/25 transition hover:bg-[#EA580C] disabled:opacity-50"
            >
              {loading ? 'Creating account...' : 'Create Account & Start Ordering'}
            </button>
          </div>
        </form>

        <p className="text-center text-xs text-[#57534E]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#FF6B35] hover:text-[#EA580C]">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
