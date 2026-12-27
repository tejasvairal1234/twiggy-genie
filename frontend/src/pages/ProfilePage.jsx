import { useQuery } from '@tanstack/react-query';
import { Pencil, Save, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useToastStore } from '../store/useToastStore.js';

const CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Pune', 'Chennai'];
const DIETS = ['veg', 'jain', 'egg', 'nonveg'];
const ALLERGENS = ['peanut', 'tree_nut', 'dairy', 'gluten', 'soy', 'egg', 'shellfish'];

function buildFormFromUser(user) {
  return {
    name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
    city: user?.city || 'Bengaluru',
    diet: user?.diet || 'veg',
    allergens: Array.isArray(user?.allergens) ? user.allergens : [],
    defaultBudget: user?.defaultBudget ?? 500,
  };
}

export function ProfilePage() {
  const { user, setUser } = useAuthStore();
  const addToast = useToastStore((s) => s.addToast);

  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState(() => buildFormFromUser(user));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEditing) {
      setForm(buildFormFromUser(user));
    }
  }, [user, isEditing]);

  const { data: ordersData } = useQuery({
    queryKey: ['profile-orders'],
    queryFn: () => apiRequest('/orders'),
  });

  const orders = ordersData?.orders || [];

  const toggleAllergen = (item) => {
    setForm((prev) => ({
      ...prev,
      allergens: prev.allergens.includes(item)
        ? prev.allergens.filter((a) => a !== item)
        : [...prev.allergens, item],
    }));
  };

  const handleCancel = () => {
    setForm(buildFormFromUser(user));
    setIsEditing(false);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiRequest('/auth/me', {
        method: 'PATCH',
        body: form,
      });
      setUser(res.user);
      setIsEditing(false);
      addToast({
        title: 'Profile updated',
        message: 'Backend and MCP guardrails updated immediately.',
        type: 'success',
      });
    } catch (err) {
      addToast({ title: 'Update failed', message: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-7 neu-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[#1C1917] flex items-center gap-2">
              Profile & Guardrails
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
            </h1>
            <p className="text-xs text-[#57534E] mt-1">{user?.email}</p>
          </div>

          {!isEditing && (
            <button
              type="button"
              onClick={() => {
                setForm(buildFormFromUser(user));
                setIsEditing(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-[#FF6B35]/35 bg-[#FF6B35]/10 px-4 py-2 text-xs font-bold text-[#EA580C] hover:bg-[#FF6B35] hover:text-white transition"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Profile
            </button>
          )}
        </div>

        {!isEditing ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#F2E4D3] bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                  Name
                </p>
                <p className="mt-1 text-sm font-semibold text-[#1C1917]">{user?.name || '—'}</p>
              </div>

              <div className="rounded-2xl border border-[#F2E4D3] bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                  Phone
                </p>
                <p className="mt-1 text-sm font-semibold text-[#1C1917]">
                  {user?.phone || 'Not set'}
                </p>
              </div>

              <div className="rounded-2xl border border-[#F2E4D3] bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                  City
                </p>
                <p className="mt-1 text-sm font-semibold text-[#1C1917]">{user?.city || '—'}</p>
              </div>

              <div className="rounded-2xl border border-[#F2E4D3] bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                  Default Budget
                </p>
                <p className="mt-1 text-sm font-bold text-[#FF6B35]">
                  ₹{user?.defaultBudget ?? 500}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#F2E4D3] bg-white p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                Delivery Address
              </p>
              <p className="mt-1 text-sm font-semibold text-[#1C1917]">{user?.address || '—'}</p>
            </div>

            <div className="rounded-2xl border border-[#F2E4D3] bg-white p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                Dietary Preference
              </p>
              <span className="mt-2 inline-block rounded-lg border border-[#FF6B35]/30 bg-[#FF6B35]/10 px-3 py-1 text-xs font-bold uppercase text-[#EA580C]">
                {user?.diet || 'veg'}
              </span>
            </div>

            <div className="rounded-2xl border border-[#F2E4D3] bg-white p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                Declared Allergens
              </p>
              {user?.allergens?.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {user.allergens.map((a) => (
                    <span
                      key={a}
                      className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800"
                    >
                      {a}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-xs text-[#78716C]">No allergens declared</p>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#57534E] mb-1">Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-[#E7D8C5] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] outline-none focus:border-[#FF6B35]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#57534E] mb-1">Phone</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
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
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-1">
                Delivery Address
              </label>
              <input
                type="text"
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full rounded-xl border border-[#E7D8C5] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] outline-none focus:border-[#FF6B35]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-2">
                Dietary Preference
              </label>
              <div className="grid grid-cols-4 gap-2">
                {DIETS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setForm({ ...form, diet: d })}
                    className={`rounded-xl border py-2 text-xs font-bold uppercase transition ${
                      form.diet === d
                        ? 'border-[#FF6B35] bg-[#FF6B35]/15 text-[#EA580C]'
                        : 'border-[#E7D8C5] bg-white text-[#57534E]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#57534E] mb-2">
                Declared Allergens
              </label>
              <div className="flex flex-wrap gap-2">
                {ALLERGENS.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => toggleAllergen(a)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      form.allergens.includes(a)
                        ? 'border-amber-400 bg-amber-50 text-amber-800'
                        : 'border-[#E7D8C5] bg-white text-[#57534E]'
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#FF6B35] px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-[#FF6B35]/20 hover:bg-[#EA580C] disabled:opacity-50 transition"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleCancel}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-[#E7D8C5] bg-white px-5 py-2.5 text-sm font-semibold text-[#57534E] hover:text-[#1C1917] transition"
              >
                <X className="h-4 w-4" />
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="lg:col-span-5 neu-card rounded-3xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#1C1917]">Previous Orders</h2>
        {orders.length === 0 ? (
          <p className="text-xs text-[#57534E] py-8">No previous orders yet.</p>
        ) : (
          <div className="space-y-3 max-h-[500px] overflow-y-auto">
            {orders.map((o) => (
              <Link
                key={o.id}
                to={`/orders/${o.id}`}
                className="block rounded-2xl border border-[#F2E4D3] bg-white p-4 hover:border-[#FF6B35]/50 transition"
              >
                <div className="flex justify-between text-sm font-bold text-[#1C1917]">
                  <span>{o.restaurant?.name}</span>
                  <span className="text-[#FF6B35]">₹{o.totalAmount}</span>
                </div>
                <p className="text-xs text-[#57534E] mt-1">
                  {o.status} • {new Date(o.createdAt).toLocaleDateString()}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
