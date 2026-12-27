import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Flame,
  Heart,
  MapPin,
  Package,
  Search,
  Sparkles,
  Tag,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RestaurantCard } from '../components/RestaurantCard.jsx';
import { RestaurantGridSkeleton } from '../components/Skeletons.jsx';
import { apiRequest } from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useToastStore } from '../store/useToastStore.js';

const DAILY_OFFERS = [
  {
    code: 'GENIE500',
    title: 'Zero Delivery Fee',
    desc: 'Automatic free delivery on all orders ₹500 and above.',
  },
  {
    code: 'JAINPURE',
    title: 'Verified Jain Kitchens',
    desc: '100% Jain-compatible filter enforced directly in backend.',
  },
  {
    code: 'SAFETASTE',
    title: 'Allergen Shield',
    desc: 'Fail-closed protection for peanuts, dairy, gluten, soy & shellfish.',
  },
];

export function DashboardPage() {
  const { user, setUser } = useAuthStore();
  const addToast = useToastStore((s) => s.addToast);
  const navigate = useNavigate();
  const [quickPrompt, setQuickPrompt] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const { data: recData, isLoading: recLoading } = useQuery({
    queryKey: ['dashboard-restaurants', user?.city],
    queryFn: () =>
      apiRequest(
        `/restaurants?location=${encodeURIComponent(user?.city || 'Bengaluru')}&onlyOpen=true&limit=6`
      ),
  });

  const { data: ordersData } = useQuery({
    queryKey: ['dashboard-orders'],
    queryFn: () => apiRequest('/orders'),
  });

  const { data: trendingData } = useQuery({
    queryKey: ['dashboard-trending-dishes'],
    queryFn: () => apiRequest('/restaurants/trending/dishes'),
  });

  const { data: favData } = useQuery({
    queryKey: ['dashboard-favorites', user?.favorites],
    queryFn: () => apiRequest('/auth/favorites'),
  });

  const recommended = recData?.restaurants || [];
  const orders = ordersData?.orders || [];
  const popularDishes = trendingData?.dishes || [];
  const favoriteRestaurants = favData?.restaurants || [];

  const chartData =
    orders.length > 0
      ? orders.slice(0, 6).map((o, idx) => ({
          name: o.restaurant?.name?.split(' ')[0] || `Order ${idx + 1}`,
          total: o.totalAmount,
        }))
      : [
          { name: 'South Indian', total: 280 },
          { name: 'Biryani', total: 420 },
          { name: 'Healthy', total: 310 },
          { name: 'Street Food', total: 195 },
        ];

  const handleToggleFavorite = async (restaurantId) => {
    try {
      const data = await apiRequest(`/auth/favorites/${restaurantId}`, { method: 'POST' });
      setUser(data.user);
      const isAdded = (data.user?.favorites || []).includes(restaurantId);
      addToast({
        title: isAdded ? 'Added to favorites' : 'Removed from favorites',
        type: 'success',
      });
    } catch (err) {
      addToast({ title: 'Could not update favorites', message: err.message, type: 'error' });
    }
  };

  const handleAskGenie = (e) => {
    e.preventDefault();
    if (!quickPrompt.trim()) return;
    navigate('/genie', { state: { initialPrompt: quickPrompt.trim() } });
  };

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/restaurants?query=${encodeURIComponent(searchTerm.trim())}`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
      {/* Welcome & Genie Shortcut */}
      <section className="glass-surface rounded-3xl p-6 sm:p-8 relative overflow-hidden">
        <div className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-[#FF6B35]/15 blur-3xl" />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#EA580C]">
              <MapPin className="h-3.5 w-3.5 text-[#FF6B35]" />
              {user?.address}, {user?.city}
              <span className="rounded-lg bg-[#FF6B35]/12 px-2 py-0.5 text-[10px] font-bold uppercase text-[#EA580C]">
                {user?.diet}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#1C1917]">
              Welcome back, {user?.name?.split(' ')[0] || 'Foodie'}
            </h1>
            <p className="text-sm text-[#57534E]">
              Budget cap ₹{user?.defaultBudget || 500} • Allergens:{' '}
              {user?.allergens?.length ? user.allergens.join(', ') : 'None declared'}
            </p>
          </div>

          <form onSubmit={handleAskGenie} className="flex w-full lg:max-w-lg gap-2">
            <div className="relative flex-1">
              <Sparkles className="absolute left-3.5 top-3.5 h-4 w-4 text-[#FF6B35]" />
              <input
                type="text"
                value={quickPrompt}
                onChange={(e) => setQuickPrompt(e.target.value)}
                placeholder="Ask Genie: spicy veg under ₹300 in 30 mins..."
                className="w-full rounded-2xl border border-[#E7D8C5] bg-white py-3 pl-10 pr-4 text-sm text-[#1C1917] shadow-sm outline-none focus:border-[#FF6B35]"
              />
            </div>
            <button
              type="submit"
              className="shrink-0 inline-flex items-center gap-2 rounded-2xl bg-[#FF6B35] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#FF6B35]/25 hover:bg-[#EA580C] transition"
            >
              Ask Genie
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Search restaurants bar */}
        <form onSubmit={handleSearch} className="mt-6 flex gap-2 max-w-md">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#78716C]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search restaurants or cuisines..."
              className="w-full rounded-xl border border-[#E7D8C5] bg-white py-2 pl-9 pr-3 text-xs text-[#1C1917] outline-none focus:border-[#FF6B35]"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl border border-[#E7D8C5] bg-white px-4 py-2 text-xs font-semibold text-[#1C1917] shadow-sm hover:border-[#FF6B35]/50"
          >
            Search
          </button>
        </form>
      </section>

      {/* Daily Offers */}
      <section className="grid gap-4 md:grid-cols-3">
        {DAILY_OFFERS.map((offer) => (
          <div key={offer.code} className="neu-card rounded-3xl p-5 flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FF6B35]/12 text-[#FF6B35]">
              <Tag className="h-5 w-5" />
            </div>
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#EA580C]">
                {offer.code}
              </span>
              <h3 className="font-display text-sm font-bold text-[#1C1917] mt-0.5">{offer.title}</h3>
              <p className="text-xs text-[#57534E] mt-1">{offer.desc}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Recommended Restaurants */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1C1917] flex items-center gap-2">
              <Flame className="h-5 w-5 text-[#FF6B35]" />
              Recommended in {user?.city || 'Your City'}
            </h2>
            <p className="text-xs text-[#57534E]">
              Filtered automatically for your {user?.diet} diet and allergen profile
            </p>
          </div>
          <Link to="/restaurants" className="text-xs font-semibold text-[#FF6B35] hover:text-[#EA580C]">
            See all →
          </Link>
        </div>

        {recLoading ? (
          <RestaurantGridSkeleton count={3} />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {recommended.map((r) => (
              <RestaurantCard
                key={r.id}
                restaurant={r}
                isFavorite={(user?.favorites || []).includes(r.id)}
                onToggleFavorite={handleToggleFavorite}
              />
            ))}
          </div>
        )}
      </section>

      {/* Popular Dishes */}
      {popularDishes.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-[#1C1917]">Popular Safe Dishes</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {popularDishes.map((dish) => (
              <Link
                key={dish.id}
                to={`/restaurants/${dish.restaurantId}`}
                className="neu-card flex items-center gap-3.5 rounded-3xl p-3.5 hover:border-[#FF6B35]/40 hover:-translate-y-1 transition"
              >
                <img
                  src={dish.image}
                  alt={dish.name}
                  className="h-16 w-16 rounded-2xl object-cover shrink-0 shadow-sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#1C1917]">{dish.name}</p>
                  <p className="truncate text-xs text-[#57534E]">{dish.restaurant?.name}</p>
                  <p className="mt-1 text-xs font-semibold text-[#FF6B35]">
                    ₹{dish.price} • ★ {dish.rating}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Analytics + Recent Orders + Favorites */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 neu-card rounded-3xl p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-[#1C1917]">Order Spend Insights (₹)</h3>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="#78716C" fontSize={11} />
                <YAxis stroke="#78716C" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #F2E4D3',
                    borderRadius: '14px',
                    color: '#1C1917',
                    boxShadow: '0 10px 25px -8px rgba(28,25,23,0.12)',
                  }}
                />
                <Bar dataKey="total" fill="#FF6B35" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 neu-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#1C1917] flex items-center gap-2">
              <Package className="h-4 w-4 text-[#FF6B35]" />
              Previous Orders
            </h3>
            <Link to="/orders" className="text-xs font-semibold text-[#FF6B35]">
              View all
            </Link>
          </div>
          {orders.length === 0 ? (
            <p className="text-xs text-[#57534E] py-6">
              No orders placed yet. Ask Genie to order your first meal!
            </p>
          ) : (
            <div className="space-y-3">
              {orders.slice(0, 4).map((o) => (
                <Link
                  key={o.id}
                  to={`/orders/${o.id}`}
                  className="flex items-center justify-between rounded-2xl border border-[#F2E4D3] bg-white p-3 hover:border-[#FF6B35]/50 transition"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#1C1917]">
                      {o.restaurant?.name}
                    </p>
                    <p className="text-[11px] text-[#57534E]">
                      {o.items?.length || 0} items • {o.status}
                    </p>
                  </div>
                  <span className="font-display text-sm font-bold text-[#FF6B35]">
                    ₹{o.totalAmount}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-3 neu-card rounded-3xl p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-[#1C1917] flex items-center gap-2">
            <Heart className="h-4 w-4 text-[#FF6B35]" />
            Favorites
          </h3>
          {favoriteRestaurants.length === 0 ? (
            <p className="text-xs text-[#57534E] py-6">
              Tap the heart icon on any restaurant card to save your go-to kitchens here.
            </p>
          ) : (
            <div className="space-y-2.5">
              {favoriteRestaurants.map((r) => (
                <Link
                  key={r.id}
                  to={`/restaurants/${r.id}`}
                  className="block rounded-2xl border border-[#F2E4D3] bg-white p-3 hover:border-[#FF6B35]/50 transition"
                >
                  <p className="text-sm font-semibold text-[#1C1917] truncate">{r.name}</p>
                  <p className="text-[11px] text-[#57534E]">
                    {r.cuisine} • ★ {r.rating}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
