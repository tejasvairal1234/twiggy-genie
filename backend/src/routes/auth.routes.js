import express from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  getFavoriteRestaurants,
  getUserProfile,
  loginUser,
  signupUser,
  toggleFavoriteRestaurant,
  updateUserProfile,
} from '../services/auth.service.js';

const router = express.Router();

const signupSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6).max(128),
  phone: z.string().max(25).optional(),
  city: z.string().min(2).max(60).optional().default('Bengaluru'),
  address: z.string().min(3).max(200).optional(),
  diet: z.enum(['veg', 'jain', 'egg', 'nonveg']).optional().default('veg'),
  allergens: z.array(z.string()).optional().default([]),
  defaultBudget: z.coerce.number().positive().max(100000).optional().default(500),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const updateProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  phone: z.string().max(25).nullable().optional(),
  address: z.string().min(3).max(200).optional(),
  city: z.string().min(2).max(60).optional(),
  diet: z.enum(['veg', 'jain', 'egg', 'nonveg']).optional(),
  allergens: z.array(z.string()).optional(),
  defaultBudget: z.coerce.number().positive().max(100000).optional(),
});

router.post('/signup', validateBody(signupSchema), async (req, res, next) => {
  try {
    const result = await signupUser(req.validatedBody);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/login', validateBody(loginSchema), async (req, res, next) => {
  try {
    const result = await loginUser(req.validatedBody);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await getUserProfile(req.user.id);
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.patch('/me', requireAuth, validateBody(updateProfileSchema), async (req, res, next) => {
  try {
    const user = await updateUserProfile(req.user.id, req.validatedBody);
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.get('/favorites', requireAuth, async (req, res, next) => {
  try {
    const restaurants = await getFavoriteRestaurants(req.user.id);
    res.json({ restaurants });
  } catch (err) {
    next(err);
  }
});

router.post('/favorites/:restaurantId', requireAuth, async (req, res, next) => {
  try {
    const user = await toggleFavoriteRestaurant(req.user.id, req.params.restaurantId);
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

export default router;
