import { useQuery } from '@tanstack/react-query';
import { Filter, Search, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RestaurantCard } from '../components/RestaurantCard.jsx';
import { RestaurantGridSkeleton } from '../components/Skeletons.jsx';
import { apiRequest } from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useToastStore } from '../store/useToastStore.js';

const CUISINES = [
  'All',
  'South Indian',
  'North Indian',
  'Biryani',
  'Chinese',
  'Street Food',
  'Healthy',
  'Desserts',
  'Seafood',
];

const CITIES = ['All', 'Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Pune', 'Chennai'];

export function RestaurantsPage() {
  const [searchParams] = useSearchParams();
  const { user, setUser, token } = useAuthStore();
  const addToast = useToastStore((s) => s.addToast);

  const [query, setQuery] = useState(searchParams.get('query') || '');
  const [cuisine, setCuisine] = useState('All');
  const [location, setLocation] = useState(user?.city || 'All');
  const [veg, setVeg] = useState(false);
  const [jainFriendly, setJainFriendly] = useState(false);
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState('');
  const [maxDeliveryEta, setMaxDeliveryEta] = useState('');
  const [onlyOpen, setOnlyOpen] = useState(false);

  const params = new URLSearchParams();
  if (query.trim()) params.set('query', query.trim());
  if (cuisine !== 'All') params.set('cuisine', cuisine);
  if (location !== 'All') params.set('location', location);
  if (veg) params.set('veg', 'true');
  if (jainFriendly) params.set('jainFriendly', 'true');
  if (maxPrice) params.set('maxPrice', maxPrice);
  if (minRating) params.set('minRating', minRating);
  if (maxDeliveryEta) params.set('maxDeliveryEta', maxDeliveryEta);
  if (onlyOpen) params.set('onlyOpen', 'true');

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['restaurants', params.toString()],
    queryFn: () => apiRequest(`/restaurants?${params.toString()}`),
  });

  const restaurants = data?.restaurants || [];

  const handleToggleFavorite = async (restaurantId) => {
    if (!token) {
      addToast({ title: 'Login required', message: 'Sign in to save favorites.', type: 'info' });
      return;
    }
    try {
      const res = await apiRequest(`/auth/favorites/${restaurantId}`, { method: 'POST' });
      setUser(res.user);
      const isAdded = (res.user?.favorites || []).includes(restaurantId);
      addToast({
        title: isAdded ? 'Added to favorites' : 'Removed from favorites',
        type: 'success',
      });
    } catch (err) {
      addToast({ title: 'Error', message: err.message, type: 'error' });
    }
  };

  const resetFilters = () => {
    setQuery('');
    setCuisine('All');
    setLocation('All');
    setVeg(false);
    setJainFriendly(false);
    setMaxPrice('');
    setMinRating('');
    setMaxDeliveryEta('');
    setOnlyOpen(false);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#1C1917]">
            Discover Restaurants
          </h1>
          <p className="text-sm text-[#57534E] mt-1">
            {restaurants.length} matching kitchens across India
          </p>
        </div>

        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7D8C5] bg-white px-3.5 py-2 text-xs font-semibold text-[#57534E] shadow-sm hover:text-[#1C1917]"
        >
          <X className="h-3.5 w-3.5" />
          Reset Filters
        </button>
      </div>

      {/* Filter Bar */}
      <div className="neu-card rounded-3xl p-5 space-y-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#78716C]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search restaurant name or cuisine..."
              className="w-full rounded-xl border border-[#E7D8C5] bg-white py-2.5 pl-10 pr-4 text-sm text-[#1C1917] outline-none focus:border-[#FF6B35]"
            />
          </div>

          <select
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="rounded-xl border border-[#E7D8C5] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] outline-none focus:border-[#FF6B35]"
          >
            {CITIES.map((c) => (
              <option key={c} value={c}>
                City: {c}
              </option>
            ))}
          </select>

          <select
            value={cuisine}
            onChange={(e) => setCuisine(e.target.value)}
            className="rounded-xl border border-[#E7D8C5] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] outline-none focus:border-[#FF6B35]"
          >
            {CUISINES.map((c) => (
              <option key={c} value={c}>
                Cuisine: {c}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#57534E]">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#FF6B35]" />
            Filters:
          </span>

          <button
            type="button"
            onClick={() => setVeg((v) => !v)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              veg
                ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                : 'border-[#E7D8C5] bg-white text-[#57534E]'
            }`}
          >
            Pure Veg Dishes
          </button>

          <button
            type="button"
            onClick={() => setJainFriendly((v) => !v)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              jainFriendly
                ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                : 'border-[#E7D8C5] bg-white text-[#57534E]'
            }`}
          >
            Jain-Friendly
          </button>

          <button
            type="button"
            onClick={() => setOnlyOpen((v) => !v)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              onlyOpen
                ? 'border-[#FF6B35] bg-[#FF6B35]/12 text-[#EA580C]'
                : 'border-[#E7D8C5] bg-white text-[#57534E]'
            }`}
          >
            Open Now Only
          </button>

          <select
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="rounded-xl border border-[#E7D8C5] bg-white px-3 py-1.5 text-xs text-[#1C1917] outline-none"
          >
            <option value="">Any Price</option>
            <option value="200">Dishes ≤ ₹200</option>
            <option value="300">Dishes ≤ ₹300</option>
            <option value="500">Dishes ≤ ₹500</option>
          </select>

          <select
            value={minRating}
            onChange={(e) => setMinRating(e.target.value)}
            className="rounded-xl border border-[#E7D8C5] bg-white px-3 py-1.5 text-xs text-[#1C1917] outline-none"
          >
            <option value="">Any Rating</option>
            <option value="4.0">4.0+ ★</option>
            <option value="4.5">4.5+ ★</option>
          </select>

          <select
            value={maxDeliveryEta}
            onChange={(e) => setMaxDeliveryEta(e.target.value)}
            className="rounded-xl border border-[#E7D8C5] bg-white px-3 py-1.5 text-xs text-[#1C1917] outline-none"
          >
            <option value="">Any ETA</option>
            <option value="25">Under 25 mins</option>
            <option value="30">Under 30 mins</option>
            <option value="40">Under 40 mins</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <RestaurantGridSkeleton count={6} />
      ) : isError ? (
        <div className="neu-card rounded-3xl p-8 text-center text-sm text-rose-600">
          Failed to load restaurants: {error.message}
        </div>
      ) : restaurants.length === 0 ? (
        <div className="neu-card rounded-3xl p-12 text-center space-y-3">
          <Filter className="mx-auto h-8 w-8 text-[#78716C]" />
          <h3 className="font-display text-lg font-bold text-[#1C1917]">No matching restaurants</h3>
          <p className="text-sm text-[#57534E]">
            Try clearing a filter or changing your city selection.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {restaurants.map((r) => (
            <RestaurantCard
              key={r.id}
              restaurant={r}
              isFavorite={(user?.favorites || []).includes(r.id)}
              onToggleFavorite={handleToggleFavorite}
            />
          ))}
        </div>
      )}
    </div>
  );
}
