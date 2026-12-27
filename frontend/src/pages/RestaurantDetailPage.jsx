import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Clock, MapPin, Search, ShieldAlert, Star, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DishCard } from '../components/DishCard.jsx';
import { MenuSkeleton } from '../components/Skeletons.jsx';
import { apiRequest } from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useCartStore } from '../store/useCartStore.js';
import { useToastStore } from '../store/useToastStore.js';

export function RestaurantDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token, user } = useAuthStore();
  const { addItem, openCart } = useCartStore();
  const addToast = useToastStore((s) => s.addToast);

  const [dishQuery, setDishQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [jainOnly, setJainOnly] = useState(false);
  const [safeOnly, setSafeOnly] = useState(Boolean(token));

  const { data: restaurantData, isLoading: rLoading } = useQuery({
    queryKey: ['restaurant', id],
    queryFn: () => apiRequest(`/restaurants/${id}`),
  });

  const menuParams = new URLSearchParams();
  if (selectedCategory !== 'All') menuParams.set('category', selectedCategory);
  if (vegOnly) menuParams.set('vegOnly', 'true');
  if (jainOnly) menuParams.set('jainOnly', 'true');
  if (token && safeOnly) menuParams.set('safeOnly', 'true');

  const { data: menuData, isLoading: mLoading } = useQuery({
    queryKey: ['restaurant-menu', id, menuParams.toString(), user?.diet, user?.allergens],
    queryFn: () => apiRequest(`/restaurants/${id}/menu?${menuParams.toString()}`),
  });

  const restaurant = restaurantData?.restaurant;
  const categories = ['All', ...(menuData?.categories || [])];
  const items = menuData?.items || [];
  const normalizedQuery = dishQuery.trim().toLowerCase();
  const filteredItems = normalizedQuery
    ? items.filter(
        (dish) =>
          dish.name?.toLowerCase().includes(normalizedQuery) ||
          dish.category?.toLowerCase().includes(normalizedQuery) ||
          dish.description?.toLowerCase().includes(normalizedQuery)
      )
    : items;

  const handleAddToCart = async (dish) => {
    if (!token) {
      addToast({
        title: 'Sign in to order',
        message: 'Log in so Genie can enforce your dietary and allergen guardrails.',
        type: 'info',
      });
      navigate('/login');
      return;
    }

    try {
      await addItem(dish.id, 1, false);
      addToast({
        title: 'Added to cart',
        message: `${dish.name} (₹${dish.price}) added.`,
        type: 'success',
      });
      openCart();
    } catch (err) {
      if (err.code === 'CART_RESTAURANT_MISMATCH') {
        const confirmed = window.confirm(
          `${err.message}\n\nReplace your existing cart with this item?`
        );
        if (confirmed) {
          try {
            await addItem(dish.id, 1, true);
            addToast({
              title: 'Cart updated',
              message: `Started a fresh cart with ${dish.name}.`,
              type: 'success',
            });
            openCart();
          } catch (replaceErr) {
            addToast({ title: 'Blocked by Guardrail', message: replaceErr.message, type: 'error' });
          }
        }
        return;
      }
      addToast({ title: 'Blocked by Guardrail', message: err.message, type: 'error' });
    }
  };

  if (rLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
        <div className="h-56 rounded-3xl bg-[#F5EAE0] animate-pulse" />
        <MenuSkeleton count={6} />
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#1C1917]">Restaurant not found</h2>
        <Link to="/restaurants" className="text-sm font-semibold text-[#FF6B35]">
          ← Back to Restaurants
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <Link
        to="/restaurants"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#57534E] hover:text-[#1C1917]"
      >
        <ArrowLeft className="h-4 w-4" />
        All Restaurants
      </Link>

      {/* Banner */}
      <div className="neu-card overflow-hidden rounded-3xl">
        <div className="relative h-56 sm:h-64 w-full">
          <img
            src={restaurant.image}
            alt={restaurant.name}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1C1917]/85 via-[#1C1917]/30 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="rounded-lg bg-[#FF6B35] px-2.5 py-0.5 text-xs font-bold text-white shadow">
                  {restaurant.cuisine}
                </span>
                <span
                  className={`rounded-lg px-2.5 py-0.5 text-xs font-bold ${
                    restaurant.isOpen
                      ? 'bg-emerald-500 text-white'
                      : 'bg-rose-500 text-white'
                  }`}
                >
                  {restaurant.isOpen ? 'Open Now' : 'Currently Closed'}
                </span>
              </div>
              <h1 className="font-display text-3xl font-extrabold text-white drop-shadow">
                {restaurant.name}
              </h1>
            </div>

            <div className="flex items-center gap-4 rounded-2xl bg-white/95 px-4 py-2.5 backdrop-blur shadow-lg">
              <div className="flex items-center gap-1 text-sm font-bold text-[#1C1917]">
                <Star className="h-4 w-4 fill-[#FF6B35] text-[#FF6B35]" />
                {Number(restaurant.rating).toFixed(1)}
              </div>
              <div className="h-4 w-px bg-[#E7D8C5]" />
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1C1917]">
                <Clock className="h-4 w-4 text-[#FF6B35]" />
                {restaurant.deliveryEtaMinutes || 25} mins
              </div>
              <div className="h-4 w-px bg-[#E7D8C5]" />
              <div className="flex items-center gap-1 text-xs text-[#57534E]">
                <MapPin className="h-3.5 w-3.5 text-[#FF6B35]" />
                {restaurant.city}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-white text-xs text-[#57534E] border-t border-[#F2E4D3]">
          <span>Hours: {restaurant.openingHours}</span>
          <span>Price Band: {'₹'.repeat(restaurant.priceBand || 2)}</span>
        </div>
      </div>

      {!restaurant.isOpen && (
        <div className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0" />
          This kitchen is currently closed. Ordering is blocked until it reopens.
        </div>
      )}

      {/* Search & Category & Diet Tabs */}
      <div className="neu-card rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1C1917]">Menu</h2>
            <p className="text-xs text-[#57534E]">
              {filteredItems.length} {filteredItems.length === 1 ? 'dish' : 'dishes'} available
            </p>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
            <input
              type="text"
              aria-label={`Search dishes in ${restaurant.name}`}
              value={dishQuery}
              onChange={(e) => setDishQuery(e.target.value)}
              placeholder={`Search dishes in ${restaurant.name}...`}
              className="w-full rounded-xl border border-[#E7D8C5] bg-white py-2.5 pl-10 pr-9 text-sm text-[#1C1917] outline-none focus:border-[#FF6B35]"
            />
            {dishQuery && (
              <button
                type="button"
                aria-label="Clear dish search"
                onClick={() => setDishQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#78716C] hover:text-[#1C1917]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                selectedCategory === cat
                  ? 'bg-[#FF6B35] text-white shadow-md shadow-[#FF6B35]/20'
                  : 'border border-[#E7D8C5] bg-white text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {token && (
            <button
              type="button"
              onClick={() => setSafeOnly((v) => !v)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                safeOnly
                  ? 'border-[#FF6B35] bg-[#FF6B35]/12 text-[#EA580C]'
                  : 'border-[#E7D8C5] bg-white text-[#57534E]'
              }`}
            >
              Safe for my profile ({user?.diet || 'veg'})
            </button>
          )}
          <button
            type="button"
            onClick={() => setVegOnly((v) => !v)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
              vegOnly
                ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                : 'border-[#E7D8C5] bg-white text-[#57534E]'
            }`}
          >
            Veg Only
          </button>
          <button
            type="button"
            onClick={() => setJainOnly((v) => !v)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
              jainOnly
                ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                : 'border-[#E7D8C5] bg-white text-[#57534E]'
            }`}
          >
            Jain Only
          </button>
        </div>
        </div>
      </div>

      {/* Menu Grid */}
      {mLoading ? (
        <MenuSkeleton count={6} />
      ) : filteredItems.length === 0 ? (
        <div className="neu-card rounded-3xl p-10 text-center text-sm text-[#57534E] space-y-3">
          <p>
            {normalizedQuery
              ? `No dishes matching "${dishQuery.trim()}" in this menu.`
              : 'No dishes match the selected category or dietary filters.'}
          </p>
          {normalizedQuery && (
            <button
              type="button"
              onClick={() => setDishQuery('')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7D8C5] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1C1917] hover:border-[#FF6B35]"
            >
              <X className="h-3.5 w-3.5" />
              Clear search
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredItems.map((dish) => (
            <DishCard
              key={dish.id}
              dish={dish}
              disabled={!restaurant.isOpen}
              onAddToCart={handleAddToCart}
            />
          ))}
        </div>
      )}
    </div>
  );
}
