import express from 'express';
import { z } from 'zod';
import {
  getConversation,
  listConversations,
  runGenieTurn,
} from '../agent/genieAgent.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { notFound } from '../utils/errors.js';

const router = express.Router();

export const chatSchema = z.object({
  message: z.string().min(1).max(2000),
  conversationId: z
    .string()
    .nullish()
    .transform((v) => (v && v.trim() ? v.trim() : undefined)),
});

router.use(requireAuth);

router.get('/conversations', async (req, res, next) => {
  try {
    const conversations = await listConversations(req.user.id);
    res.json({ conversations });
  } catch (err) {
    next(err);
  }
});

router.get('/conversations/:id', async (req, res, next) => {
  try {
    const conversation = await getConversation(req.user.id, req.params.id);
    if (!conversation) throw notFound('Conversation not found', 'CONVERSATION_NOT_FOUND');
    res.json({ conversation });
  } catch (err) {
    next(err);
  }
});

router.post('/message', validateBody(chatSchema), async (req, res, next) => {
  try {
    const result = await runGenieTurn({
      user: req.user,
      bearerToken: req.authToken,
      conversationId: req.validatedBody.conversationId,
      message: req.validatedBody.message,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/stream', validateBody(chatSchema), async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const sendSse = (event, data) => {
    try {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    } catch {
      // Ignore closed connection
    }
  };

  try {
    await runGenieTurn({
      user: req.user,
      bearerToken: req.authToken,
      conversationId: req.validatedBody.conversationId,
      message: req.validatedBody.message,
      onEvent: sendSse,
    });
  } catch (err) {
    sendSse('error', {
      code: err.code || 'CHAT_ERROR',
      message: err.message || 'Genie failed to process your request',
    });
  } finally {
    res.end();
  }
});

export default router;
