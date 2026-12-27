import express from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  addToCart,
  clearCart,
  getCart,
  removeCartItem,
  updateCartItemQuantity,
} from '../services/cart.service.js';

const router = express.Router();

const addItemSchema = z.object({
  dishId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(50).default(1),
  replaceRestaurant: z.boolean().optional().default(false),
});

const updateItemSchema = z.object({
  quantity: z.coerce.number().int().min(0).max(50),
});

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const cart = await getCart(req.user.id);
    res.json({ cart });
  } catch (err) {
    next(err);
  }
});

router.post('/items', validateBody(addItemSchema), async (req, res, next) => {
  try {
    const cart = await addToCart(req.user.id, req.validatedBody);
    res.status(201).json({ cart });
  } catch (err) {
    next(err);
  }
});

router.patch('/items/:id', validateBody(updateItemSchema), async (req, res, next) => {
  try {
    const cart = await updateCartItemQuantity(
      req.user.id,
      req.params.id,
      req.validatedBody.quantity
    );
    res.json({ cart });
  } catch (err) {
    next(err);
  }
});

router.delete('/items/:id', async (req, res, next) => {
  try {
    const cart = await removeCartItem(req.user.id, req.params.id);
    res.json({ cart });
  } catch (err) {
    next(err);
  }
});

router.delete('/', async (req, res, next) => {
  try {
    const cart = await clearCart(req.user.id);
    res.json({ cart });
  } catch (err) {
    next(err);
  }
});

export default router;
