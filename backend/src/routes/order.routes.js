import express from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  cancelOrder,
  confirmOrder,
  getOrderById,
  listOrders,
  previewOrder,
} from '../services/order.service.js';
import { addOrderStreamSubscriber } from '../services/sse.service.js';

const router = express.Router();

const previewSchema = z.object({
  cartId: z
    .string()
    .nullish()
    .transform((v) => (v && v.trim() ? v.trim() : undefined)),
});

const confirmSchema = z.object({
  confirmationId: z.string().min(1),
  highValueConfirmed: z.boolean().optional().default(false),
  deliveryAddress: z
    .string()
    .min(3)
    .max(200)
    .nullish()
    .transform((v) => (v && v.trim() ? v.trim() : undefined)),
});

router.use(requireAuth);

router.post('/preview', validateBody(previewSchema), async (req, res, next) => {
  try {
    const preview = await previewOrder(req.user.id, req.validatedBody);
    res.json({ preview });
  } catch (err) {
    next(err);
  }
});

router.post('/confirm', validateBody(confirmSchema), async (req, res, next) => {
  try {
    const order = await confirmOrder(req.user.id, req.validatedBody);
    res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const orders = await listOrders(req.user.id);
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const order = await getOrderById(req.user.id, req.params.id);
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/cancel', async (req, res, next) => {
  try {
    const order = await cancelOrder(req.user.id, req.params.id);
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/stream', async (req, res, next) => {
  try {
    const order = await getOrderById(req.user.id, req.params.id);

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const initialPayload = JSON.stringify({
      type: 'order_status',
      order: {
        id: order.id,
        status: order.status,
        estimatedMinutes: order.estimatedMinutes,
        statusHistory: order.statusHistory,
        updatedAt: order.updatedAt,
      },
    });
    res.write(`event: order_status\ndata: ${initialPayload}\n\n`);

    const unsubscribe = addOrderStreamSubscriber(order.id, req.user.id, res);
    const keepAlive = setInterval(() => {
      res.write(': heartbeat\n\n');
    }, 15000);

    req.on('close', () => {
      clearInterval(keepAlive);
      unsubscribe();
      res.end();
    });
  } catch (err) {
    next(err);
  }
});

export default router;
