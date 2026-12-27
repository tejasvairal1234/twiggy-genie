import { DishModel } from '../models/dish.model.js';
import { RestaurantModel } from '../models/restaurant.model.js';
import { notFound } from '../utils/errors.js';
import { estimateDeliveryEtaMinutes } from '../utils/geo.js';
import { isDishAllowedForDiet, isDishSafeForAllergens } from './guardrails.service.js';

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function searchRestaurants({
  query,
  cuisine,
  veg,
  jainFriendly,
  maxPrice,
  minRating,
  maxDeliveryEta,
  location,
  onlyOpen,
  user,
  limit = 40,
}) {
  const filter = {};

  if (location && location.trim()) {
    filter.city = new RegExp(`^${escapeRegex(location.trim())}$`, 'i');
  }
  if (cuisine && cuisine.trim() && cuisine.toLowerCase() !== 'all') {
    filter.cuisine = new RegExp(`^${escapeRegex(cuisine.trim())}$`, 'i');
  }
  if (minRating !== undefined && minRating !== null) {
    filter.rating = { $gte: Number(minRating) };
  }
  if (onlyOpen === true) {
    filter.isOpen = true;
  }
  if (query && query.trim()) {
    const qRegex = new RegExp(escapeRegex(query.trim()), 'i');
    filter.$or = [{ name: qRegex }, { cuisine: qRegex }, { city: qRegex }];
  }

  const restaurants = await RestaurantModel.findMany(filter, {
    sort: { isOpen: -1, rating: -1 },
  });

  if (restaurants.length === 0) return [];

  const restaurantIds = restaurants.map((r) => r.id);
  const allDishes = await DishModel.findMany({ restaurantId: { $in: restaurantIds } });
  const dishesByRestaurant = new Map();
  for (const dish of allDishes) {
    if (!dishesByRestaurant.has(dish.restaurantId)) {
      dishesByRestaurant.set(dish.restaurantId, []);
    }
    dishesByRestaurant.get(dish.restaurantId).push(dish);
  }

  const userDiet = user?.diet || 'nonveg';
  const userAllergens = user?.allergens || [];
  const results = [];

  for (const r of restaurants) {
    const rDishes = dishesByRestaurant.get(r.id) || [];
    const eligibleDishes = rDishes.filter((dish) => {
      if (veg === true && !dish.isVeg) return false;
      if (jainFriendly === true && !dish.isJainFriendly) return false;
      if (maxPrice !== undefined && maxPrice !== null && dish.price > Number(maxPrice)) return false;
      if (user && !isDishAllowedForDiet(dish, userDiet)) return false;
      if (user && !isDishSafeForAllergens(dish, userAllergens).safe) return false;
      return true;
    });

    const hasDishFilters =
      veg === true ||
      jainFriendly === true ||
      (maxPrice !== undefined && maxPrice !== null) ||
      Boolean(user);

    if (hasDishFilters && eligibleDishes.length === 0) {
      continue;
    }

    const avgPrep =
      eligibleDishes.length > 0
        ? Math.round(
            eligibleDishes.reduce((sum, d) => sum + d.prepTime, 0) / eligibleDishes.length
          )
        : 20;

    const deliveryEtaMinutes = estimateDeliveryEtaMinutes(r, user, avgPrep);

    if (maxDeliveryEta !== undefined && maxDeliveryEta !== null && deliveryEtaMinutes > Number(maxDeliveryEta)) {
      continue;
    }

    const prices = (eligibleDishes.length ? eligibleDishes : rDishes).map((d) => d.price);
    const minDishPrice = prices.length ? Math.min(...prices) : 0;

    results.push({
      id: r.id,
      name: r.name,
      description: r.description,
      cuisine: r.cuisine,
      rating: r.rating,
      city: r.city,
      location: r.location,
      lat: r.lat,
      lng: r.lng,
      openingHours: r.openingHours,
      isOpen: r.isOpen,
      priceBand: r.priceBand,
      image: r.image,
      deliveryEtaMinutes,
      minDishPrice,
      matchingDishCount: eligibleDishes.length,
    });
  }

  return results.slice(0, limit);
}

export async function getRestaurantById(restaurantId, user) {
  const restaurant = await RestaurantModel.findById(restaurantId);
  if (!restaurant) {
    throw notFound(`Restaurant ${restaurantId} not found`, 'RESTAURANT_NOT_FOUND');
  }

  const dishes = await DishModel.findMany(
    { restaurantId },
    { sort: { category: 1, rating: -1 } }
  );

  const avgPrep =
    dishes.length > 0
      ? Math.round(dishes.reduce((sum, d) => sum + d.prepTime, 0) / dishes.length)
      : 20;

  return {
    ...restaurant,
    dishes,
    deliveryEtaMinutes: estimateDeliveryEtaMinutes(restaurant, user, avgPrep),
  };
}

function annotateDishForUser(d, user) {
  if (!user) {
    return { ...d, eligibleForUser: true, ineligibleReason: null };
  }
  const dietOk = isDishAllowedForDiet(d, user.diet);
  const allergenCheck = isDishSafeForAllergens(d, user.allergens);
  let ineligibleReason = null;
  if (!dietOk) {
    ineligibleReason = `Not compatible with "${user.diet}" diet (${d.vegType})`;
  } else if (!allergenCheck.safe) {
    ineligibleReason = allergenCheck.reason;
  }
  return {
    ...d,
    eligibleForUser: dietOk && allergenCheck.safe,
    ineligibleReason,
  };
}

export async function getRestaurantMenu({
  restaurantId,
  query,
  category,
  vegOnly,
  jainOnly,
  maxPrice,
  maxSpiceLevel,
  filterForUserProfile = false,
  user,
}) {
  const restaurant = await RestaurantModel.findById(restaurantId);
  if (!restaurant) {
    throw notFound(`Restaurant ${restaurantId} not found`, 'RESTAURANT_NOT_FOUND');
  }

  const filter = { restaurantId };
  if (query && query.trim()) {
    const qRegex = new RegExp(escapeRegex(query.trim()), 'i');
    filter.$or = [{ name: qRegex }, { category: qRegex }];
  }
  if (category && category.trim() && category.toLowerCase() !== 'all') {
    filter.category = new RegExp(`^${escapeRegex(category.trim())}$`, 'i');
  }
  if (vegOnly === true) {
    filter.isVeg = true;
  }
  if (jainOnly === true) {
    filter.isJainFriendly = true;
  }
  if (maxPrice !== undefined && maxPrice !== null) {
    filter.price = { $lte: Number(maxPrice) };
  }
  if (maxSpiceLevel !== undefined && maxSpiceLevel !== null) {
    filter.spiceLevel = { $lte: Number(maxSpiceLevel) };
  }

  let dishes = await DishModel.findMany(filter, { sort: { category: 1, rating: -1 } });

  const annotatedDishes = dishes.map((d) => annotateDishForUser(d, user));

  const visibleDishes =
    filterForUserProfile && user
      ? annotatedDishes.filter((d) => d.eligibleForUser)
      : annotatedDishes;

  return {
    restaurant: {
      id: restaurant.id,
      name: restaurant.name,
      cuisine: restaurant.cuisine,
      city: restaurant.city,
      rating: restaurant.rating,
      isOpen: restaurant.isOpen,
      openingHours: restaurant.openingHours,
      deliveryEtaMinutes: estimateDeliveryEtaMinutes(restaurant, user, 18),
    },
    categories: [...new Set(visibleDishes.map((d) => d.category))],
    items: visibleDishes,
  };
}

export async function getTrendingDishes({ limit = 6, user = null } = {}) {
  const openRestaurants = await RestaurantModel.findMany({ isOpen: true });
  if (openRestaurants.length === 0) return [];

  const restaurantMap = new Map(
    openRestaurants.map((r) => [
      r.id,
      { id: r.id, name: r.name, city: r.city, cuisine: r.cuisine },
    ])
  );

  const dishes = await DishModel.findMany(
    {
      restaurantId: { $in: Array.from(restaurantMap.keys()) },
      rating: { $gte: 4.5 },
    },
    { sort: { rating: -1 }, limit: 40 }
  );

  const hydrated = dishes.map((d) => ({
    ...d,
    restaurant: restaurantMap.get(d.restaurantId) || null,
  }));

  const filtered = user
    ? hydrated.filter(
        (d) =>
          isDishAllowedForDiet(d, user.diet) &&
          isDishSafeForAllergens(d, user.allergens).safe
      )
    : hydrated;

  return filtered.slice(0, limit);
}

/**
 * Search dishes across restaurants with optional dietary, price, rating, and city filters.
 */
export async function searchDishes({
  query,
  cuisine,
  veg,
  jainFriendly,
  maxPrice,
  minRating,
  maxDeliveryEta,
  location,
  onlyOpen,
  user,
  page,
  limit,
} = {}) {
  const restFilter = {};
  if (location && location.trim()) {
    restFilter.city = new RegExp(`^${escapeRegex(location.trim())}$`, 'i');
  }
  if (cuisine && cuisine.trim() && cuisine.toLowerCase() !== 'all') {
    restFilter.cuisine = new RegExp(`^${escapeRegex(cuisine.trim())}$`, 'i');
  }
  if (minRating !== undefined && minRating !== null) {
    restFilter.rating = { $gte: Number(minRating) };
  }
  if (onlyOpen === true) {
    restFilter.isOpen = true;
  }

  const hasRestaurantFilter =
    Object.keys(restFilter).length > 0 ||
    (maxDeliveryEta !== undefined && maxDeliveryEta !== null);

  const candidateRestaurants = await RestaurantModel.findMany(restFilter);
  const matchingRestaurants = candidateRestaurants
    .map((r) => ({
      id: r.id,
      name: r.name,
      cuisine: r.cuisine,
      city: r.city,
      rating: r.rating,
      isOpen: r.isOpen,
      deliveryEtaMinutes: estimateDeliveryEtaMinutes(r, user, 18),
    }))
    .filter((r) =>
      maxDeliveryEta !== undefined && maxDeliveryEta !== null
        ? r.deliveryEtaMinutes <= Number(maxDeliveryEta)
        : true
    );

  if (matchingRestaurants.length === 0) {
    return {
      dishes: [],
      total: 0,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : null,
      hasMore: false,
    };
  }

  const restaurantMap = new Map(matchingRestaurants.map((r) => [r.id, r]));

  const dishFilter = {};
  if (hasRestaurantFilter) {
    dishFilter.restaurantId = { $in: Array.from(restaurantMap.keys()) };
  }
  if (query && query.trim()) {
    const qRegex = new RegExp(escapeRegex(query.trim()), 'i');
    dishFilter.$or = [{ name: qRegex }, { category: qRegex }];
  }
  if (veg === true) {
    dishFilter.isVeg = true;
  }
  if (jainFriendly === true) {
    dishFilter.isJainFriendly = true;
  }
  if (maxPrice !== undefined && maxPrice !== null) {
    dishFilter.price = { $lte: Number(maxPrice) };
  }

  const pageNum = page ? Math.max(1, Number(page)) : 1;
  const pageSize = limit ? Number(limit) : null;
  const skip = pageSize ? (pageNum - 1) * pageSize : 0;

  const findOptions = { sort: { rating: -1, price: 1, _id: 1 } };
  if (skip > 0) findOptions.skip = skip;
  if (pageSize) findOptions.limit = pageSize;

  const [dishes, total] = pageSize
    ? await Promise.all([
        DishModel.findMany(dishFilter, findOptions),
        DishModel.count(dishFilter),
      ])
    : [await DishModel.findMany(dishFilter, findOptions), null];

  const mapped = dishes.map((d) => ({
    ...annotateDishForUser(d, user),
    restaurant: restaurantMap.get(d.restaurantId) || null,
  }));

  const resolvedTotal = total ?? mapped.length;
  return {
    dishes: mapped,
    total: resolvedTotal,
    page: pageNum,
    limit: pageSize,
    hasMore: Boolean(pageSize && skip + mapped.length < resolvedTotal),
  };
}
