import express from 'express';
import { z } from 'zod';
import { extractBearerToken, resolveUserFromToken } from '../middleware/auth.js';
import { validateQuery } from '../middleware/validate.js';
import {
  getRestaurantById,
  getRestaurantMenu,
  getTrendingDishes,
  searchDishes,
  searchRestaurants,
} from '../services/restaurant.service.js';

const router = express.Router();

async function optionalAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (token) {
      req.user = await resolveUserFromToken(token);
    }
  } catch {
    // Public discovery endpoints remain accessible without auth
  }
  next();
}

const searchQuerySchema = z.object({
  query: z.string().optional(),
  cuisine: z.string().optional(),
  veg: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  jainFriendly: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  maxPrice: z.coerce.number().positive().optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  maxDeliveryEta: z.coerce.number().positive().optional(),
  location: z.string().optional(),
  onlyOpen: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  limit: z.coerce.number().int().min(1).max(120).optional().default(120),
});

const dishSearchQuerySchema = searchQuerySchema.extend({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(5000).optional(),
});

const menuQuerySchema = z.object({
  query: z.string().optional(),
  category: z.string().optional(),
  vegOnly: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  jainOnly: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  safeOnly: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  maxPrice: z.coerce.number().positive().optional(),
  maxSpiceLevel: z.coerce.number().int().min(0).max(5).optional(),
});

router.get('/', optionalAuth, validateQuery(searchQuerySchema), async (req, res, next) => {
  try {
    const restaurants = await searchRestaurants({
      ...req.validatedQuery,
      user: req.user || null,
    });
    res.json({ restaurants, count: restaurants.length });
  } catch (err) {
    next(err);
  }
});

router.get('/trending/dishes', optionalAuth, async (req, res, next) => {
  try {
    const dishes = await getTrendingDishes({ limit: 6, user: req.user || null });
    res.json({ dishes });
  } catch (err) {
    next(err);
  }
});

router.get('/search/dishes', optionalAuth, validateQuery(dishSearchQuerySchema), async (req, res, next) => {
  try {
    const result = await searchDishes({
      ...req.validatedQuery,
      user: req.user || null,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const restaurant = await getRestaurantById(req.params.id, req.user || null);
    res.json({ restaurant });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/menu', optionalAuth, validateQuery(menuQuerySchema), async (req, res, next) => {
  try {
    const { safeOnly, ...menuFilters } = req.validatedQuery;
    const menu = await getRestaurantMenu({
      restaurantId: req.params.id,
      ...menuFilters,
      filterForUserProfile: Boolean(safeOnly),
      user: req.user || null,
    });
    res.json(menu);
  } catch (err) {
    next(err);
  }
});

export default router;
