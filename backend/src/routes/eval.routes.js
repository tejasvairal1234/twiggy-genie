import express from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';
import { createEvalTokenUser } from '../services/auth.service.js';

const router = express.Router();

const evalTokenSchema = z.object({
  diet: z.string().optional().default('veg'),
  allergens: z.array(z.string()).optional().default([]),
  city: z.string().optional().default('Pune'),
  budget: z.coerce.number().positive().optional().default(500),
});

router.post('/token', validateBody(evalTokenSchema), async (req, res, next) => {
  try {
    const { token, user } = await createEvalTokenUser(req.validatedBody);
    res.status(201).json({ token, user });
  } catch (err) {
    next(err);
  }
});

export default router;
