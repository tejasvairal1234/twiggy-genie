import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { ChevronDown, Filter, Loader2, Search, SlidersHorizontal, UtensilsCrossed, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { DishCard } from '../components/DishCard.jsx';
import { RestaurantCard } from '../components/RestaurantCard.jsx';
import { MenuSkeleton, RestaurantGridSkeleton } from '../components/Skeletons.jsx';
import { apiRequest } from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useCartStore } from '../store/useCartStore.js';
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
const DISH_PAGE_SIZE = 48;

function normalizeCityOption(city) {
  if (!city) return 'All';
  const trimmed = String(city).trim().toLowerCase();
  return CITIES.find((c) => c.toLowerCase() === trimmed) || 'All';
}

export function RestaurantsPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, setUser, token } = useAuthStore();
  const { addItem, openCart } = useCartStore();
  const addToast = useToastStore((s) => s.addToast);

  const [searchMode, setSearchMode] = useState(
    searchParams.get('mode') === 'dishes' ? 'dishes' : 'restaurants'
  );
  const [query, setQuery] = useState(searchParams.get('query') || '');
  const [debouncedQuery, setDebouncedQuery] = useState(searchParams.get('query') || '');
  const [cuisine, setCuisine] = useState('All');
  const [location, setLocation] = useState(() =>
    normalizeCityOption(searchParams.get('location') || user?.city)
  );
  const [veg, setVeg] = useState(false);
  const [jainFriendly, setJainFriendly] = useState(false);
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState('');
  const [maxDeliveryEta, setMaxDeliveryEta] = useState('');
  const [onlyOpen, setOnlyOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  const params = useMemo(() => {
    const next = new URLSearchParams();
    if (debouncedQuery) next.set('query', debouncedQuery);
    if (cuisine !== 'All') next.set('cuisine', cuisine);
    if (location !== 'All') next.set('location', location);
    if (veg) next.set('veg', 'true');
    if (jainFriendly) next.set('jainFriendly', 'true');
    if (maxPrice) next.set('maxPrice', maxPrice);
    if (minRating) next.set('minRating', minRating);
    if (maxDeliveryEta) next.set('maxDeliveryEta', maxDeliveryEta);
    if (onlyOpen) next.set('onlyOpen', 'true');
    return next;
  }, [
    debouncedQuery,
    cuisine,
    location,
    veg,
    jainFriendly,
    maxPrice,
    minRating,
    maxDeliveryEta,
    onlyOpen,
  ]);

  const paramString = params.toString();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['restaurants', paramString],
    queryFn: () => apiRequest(`/restaurants?${paramString}`),
    enabled: searchMode === 'restaurants',
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });

  const {
    data: dishesPages,
    isLoading: dishesLoading,
    isFetching: dishesFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    isError: dishesIsError,
    error: dishesError,
  } = useInfiniteQuery({
    queryKey: ['search-dishes', paramString, user?.diet, user?.allergens],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => {
      const pageParams = new URLSearchParams(params);
      pageParams.set('page', String(pageParam));
      pageParams.set('limit', String(DISH_PAGE_SIZE));
      return apiRequest(`/restaurants/search/dishes?${pageParams.toString()}`);
    },
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage?.hasMore) {
        return (lastPage.page || allPages.length) + 1;
      }
      return undefined;
    },
    enabled: searchMode === 'dishes',
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });

  const restaurants = data?.restaurants || [];

  const dishes = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const page of dishesPages?.pages || []) {
      for (const dish of page.dishes || []) {
        if (!seen.has(dish.id)) {
          seen.add(dish.id);
          list.push(dish);
        }
      }
    }
    return list;
  }, [dishesPages]);

  const totalDishes = dishesPages?.pages?.[0]?.total ?? dishes.length;
  const loadMoreRef = useRef(null);

  useEffect(() => {
    if (searchMode !== 'dishes' || !hasNextPage || isFetchingNextPage) return undefined;
    const node = loadMoreRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          fetchNextPage();
        }
      },
      { rootMargin: '700px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [searchMode, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleAddToCart = useCallback(
    async (dish) => {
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
  },
    [token, navigate, addItem, openCart, addToast]
  );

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
    setDebouncedQuery('');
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
            {searchMode === 'dishes' ? 'Search Dishes' : 'Discover Restaurants'}
          </h1>
          <p className="text-sm text-[#57534E] mt-1">
            {searchMode === 'dishes'
              ? `${totalDishes.toLocaleString('en-IN')} matching dishes across India${
                  dishes.length < totalDishes ? ` (showing ${dishes.length})` : ''
                }`
              : `${restaurants.length} matching kitchens across India`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-[#E7D8C5] bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setSearchMode('restaurants')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                searchMode === 'restaurants'
                  ? 'bg-[#FF6B35] text-white shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Restaurants
            </button>
            <button
              type="button"
              onClick={() => setSearchMode('dishes')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                searchMode === 'dishes'
                  ? 'bg-[#FF6B35] text-white shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <UtensilsCrossed className="h-3.5 w-3.5" />
              Dishes
            </button>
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
              placeholder={
                searchMode === 'dishes'
                  ? 'Search dish name or category (e.g. Paneer, Biryani, Dosa)...'
                  : 'Search restaurant name or cuisine...'
              }
              className="w-full rounded-xl border border-[#E7D8C5] bg-white py-2.5 pl-10 pr-4 text-sm text-[#1C1917] outline-none focus:border-[#FF6B35]"
            />
          </div>

          <div className="relative">
            <select
              aria-label="Filter by city"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full appearance-none cursor-pointer rounded-xl border border-[#E7D8C5] bg-white py-2.5 pl-3.5 pr-9 text-sm text-[#1C1917] outline-none focus:border-[#FF6B35]"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Cities' : c}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
          </div>

          <div className="relative">
            <select
              aria-label="Filter by cuisine"
              value={cuisine}
              onChange={(e) => setCuisine(e.target.value)}
              className="w-full appearance-none cursor-pointer rounded-xl border border-[#E7D8C5] bg-white py-2.5 pl-3.5 pr-9 text-sm text-[#1C1917] outline-none focus:border-[#FF6B35]"
            >
              {CUISINES.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Cuisines' : c}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
          </div>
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

          <div className="relative">
            <select
              aria-label="Filter by maximum price"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="appearance-none cursor-pointer rounded-xl border border-[#E7D8C5] bg-white py-1.5 pl-3 pr-8 text-xs font-medium text-[#1C1917] outline-none focus:border-[#FF6B35]"
            >
              <option value="">Any Price</option>
              <option value="200">Dishes ≤ ₹200</option>
              <option value="300">Dishes ≤ ₹300</option>
              <option value="500">Dishes ≤ ₹500</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#78716C]" />
          </div>

          <div className="relative">
            <select
              aria-label="Filter by minimum rating"
              value={minRating}
              onChange={(e) => setMinRating(e.target.value)}
              className="appearance-none cursor-pointer rounded-xl border border-[#E7D8C5] bg-white py-1.5 pl-3 pr-8 text-xs font-medium text-[#1C1917] outline-none focus:border-[#FF6B35]"
            >
              <option value="">Any Rating</option>
              <option value="4.0">4.0+ ★</option>
              <option value="4.5">4.5+ ★</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#78716C]" />
          </div>

          <div className="relative">
            <select
              aria-label="Filter by maximum delivery ETA"
              value={maxDeliveryEta}
              onChange={(e) => setMaxDeliveryEta(e.target.value)}
              className="appearance-none cursor-pointer rounded-xl border border-[#E7D8C5] bg-white py-1.5 pl-3 pr-8 text-xs font-medium text-[#1C1917] outline-none focus:border-[#FF6B35]"
            >
              <option value="">Any ETA</option>
              <option value="25">Under 25 mins</option>
              <option value="30">Under 30 mins</option>
              <option value="40">Under 40 mins</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#78716C]" />
          </div>
        </div>
      </div>

      {searchMode === 'dishes' ? (
        dishesLoading ? (
          <MenuSkeleton count={6} />
        ) : dishesIsError ? (
          <div className="neu-card rounded-3xl p-8 text-center text-sm text-rose-600">
            Failed to search dishes: {dishesError.message}
          </div>
        ) : dishes.length === 0 ? (
          <div className="neu-card rounded-3xl p-12 text-center space-y-3">
            <UtensilsCrossed className="mx-auto h-8 w-8 text-[#78716C]" />
            <h3 className="font-display text-lg font-bold text-[#1C1917]">No matching dishes</h3>
            <p className="text-sm text-[#57534E]">
              Try searching a different dish name, clearing a filter, or switching cities.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {dishesFetching && !isFetchingNextPage && (
              <div className="flex items-center gap-2 text-xs font-medium text-[#57534E]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FF6B35]" />
                Updating dishes...
              </div>
            )}

            <div className="grid gap-5 md:grid-cols-2">
              {dishes.map((dish) => (
                <div key={dish.id} className="dish-card-item space-y-1.5">
                  {dish.restaurant && (
                    <div className="flex items-center justify-between px-2 text-xs text-[#57534E]">
                      <Link
                        to={`/restaurants/${dish.restaurant.id}`}
                        className="font-semibold text-[#1C1917] hover:text-[#FF6B35] transition truncate"
                      >
                        {dish.restaurant.name} · {dish.restaurant.city}
                      </Link>
                      <span className="shrink-0">
                        {dish.restaurant.isOpen
                          ? `${dish.restaurant.deliveryEtaMinutes} min`
                          : 'Closed'}
                      </span>
                    </div>
                  )}
                  <DishCard
                    dish={dish}
                    disabled={dish.restaurant ? !dish.restaurant.isOpen : false}
                    onAddToCart={handleAddToCart}
                  />
                </div>
              ))}
            </div>

            <div ref={loadMoreRef} className="flex flex-col items-center justify-center gap-3 py-4">
              <p className="text-xs text-[#57534E]">
                Showing {dishes.length.toLocaleString('en-IN')} of{' '}
                {totalDishes.toLocaleString('en-IN')} dishes
              </p>
              {hasNextPage && (
                <button
                  type="button"
                  disabled={isFetchingNextPage}
                  onClick={() => fetchNextPage()}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#E7D8C5] bg-white px-5 py-2.5 text-xs font-semibold text-[#1C1917] shadow-sm hover:border-[#FF6B35] disabled:opacity-50"
                >
                  {isFetchingNextPage && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FF6B35]" />}
                  {isFetchingNextPage ? 'Loading more dishes...' : 'Load More Dishes'}
                </button>
              )}
            </div>
          </div>
        )
      ) : isLoading ? (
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
