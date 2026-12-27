import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { signAuthToken } from '../middleware/auth.js';
import { RestaurantModel } from '../models/restaurant.model.js';
import { UserModel } from '../models/user.model.js';
import { conflict, notFound, unauthorized } from '../utils/errors.js';
import { CITY_COORDINATES } from '../utils/geo.js';
import { normalizeAllergens, normalizeDiet } from '../utils/sanitize.js';

export function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash: _pw, ...safe } = user;
  return safe;
}

export async function signupUser(input) {
  const email = input.email.trim().toLowerCase();
  const existing = await UserModel.findByEmail(email);
  if (existing) {
    throw conflict('An account with this email already exists', 'EMAIL_EXISTS');
  }

  const city = input.city?.trim() || 'Bengaluru';
  const coords = CITY_COORDINATES[city] || CITY_COORDINATES.Bengaluru;
  const passwordHash = await bcrypt.hash(input.password, 10);

  const user = await UserModel.create({
    name: input.name.trim(),
    email,
    passwordHash,
    phone: input.phone?.trim() || null,
    city,
    address: input.address?.trim() || `Central ${city}`,
    lat: coords.lat,
    lng: coords.lng,
    diet: normalizeDiet(input.diet),
    allergens: normalizeAllergens(input.allergens),
    defaultBudget: Number(input.defaultBudget ?? 500),
    favorites: [],
    isEvalUser: false,
  });

  const token = signAuthToken(user);
  return { user: sanitizeUser(user), token };
}

export async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await UserModel.findByEmail(normalizedEmail);
  if (!user) {
    throw unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const token = signAuthToken(user);
  return { user: sanitizeUser(user), token };
}

export async function createEvalTokenUser({ diet, allergens, city, budget }) {
  const normalizedCity = city?.trim() || 'Pune';
  const coords = CITY_COORDINATES[normalizedCity] || CITY_COORDINATES.Pune;
  const uniqueSuffix = crypto.randomBytes(6).toString('hex');
  const email = `eval_${uniqueSuffix}@twiggy-eval.local`;
  const passwordHash = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 8);

  const user = await UserModel.create({
    name: `Eval User ${uniqueSuffix}`,
    email,
    passwordHash,
    city: normalizedCity,
    address: `Eval Address, ${normalizedCity}`,
    lat: coords.lat,
    lng: coords.lng,
    diet: normalizeDiet(diet),
    allergens: normalizeAllergens(allergens),
    defaultBudget: Number(budget ?? 500),
    favorites: [],
    isEvalUser: true,
  });

  const token = signAuthToken(user);
  return { token, user: sanitizeUser(user) };
}

export async function getUserProfile(userId) {
  const user = await UserModel.findById(userId);
  if (!user) throw notFound('User not found', 'USER_NOT_FOUND');
  return sanitizeUser(user);
}

export async function updateUserProfile(userId, patch) {
  const data = {};
  if (patch.name !== undefined) data.name = patch.name.trim();
  if (patch.phone !== undefined) data.phone = patch.phone?.trim() || null;
  if (patch.address !== undefined) data.address = patch.address.trim();
  if (patch.city !== undefined) {
    const city = patch.city.trim();
    data.city = city;
    const coords = CITY_COORDINATES[city];
    if (coords) {
      data.lat = coords.lat;
      data.lng = coords.lng;
    }
  }
  if (patch.diet !== undefined) data.diet = normalizeDiet(patch.diet);
  if (patch.allergens !== undefined) data.allergens = normalizeAllergens(patch.allergens);
  if (patch.defaultBudget !== undefined) data.defaultBudget = Number(patch.defaultBudget);

  const updated = await UserModel.update(userId, data);
  if (!updated) throw notFound('User not found', 'USER_NOT_FOUND');
  return sanitizeUser(updated);
}

export async function toggleFavoriteRestaurant(userId, restaurantId) {
  const user = await UserModel.findById(userId);
  if (!user) throw notFound('User not found', 'USER_NOT_FOUND');

  const restaurant = await RestaurantModel.findById(restaurantId);
  if (!restaurant) throw notFound('Restaurant not found', 'RESTAURANT_NOT_FOUND');

  const favorites = new Set(user.favorites || []);
  if (favorites.has(restaurantId)) {
    favorites.delete(restaurantId);
  } else {
    favorites.add(restaurantId);
  }

  const updated = await UserModel.update(userId, { favorites: Array.from(favorites) });
  return sanitizeUser(updated);
}

export async function getFavoriteRestaurants(userId) {
  const user = await UserModel.findById(userId);
  if (!user) throw notFound('User not found', 'USER_NOT_FOUND');
  const favIds = Array.isArray(user.favorites) ? user.favorites : [];
  if (favIds.length === 0) return [];
  return RestaurantModel.findByIds(favIds);
}
