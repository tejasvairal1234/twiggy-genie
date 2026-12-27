import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { pingDB } from './config/db.js';
import { env } from './config/env.js';
import { mountMcpRoutes } from './mcp/server.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiLimiter, authLimiter, chatLimiter } from './middleware/rateLimit.js';
import authRoutes from './routes/auth.routes.js';
import cartRoutes from './routes/cart.routes.js';
import chatRoutes from './routes/chat.routes.js';
import evalRoutes from './routes/eval.routes.js';
import orderRoutes from './routes/order.routes.js';
import restaurantRoutes from './routes/restaurant.routes.js';

function getAllowedOrigins() {
  const configured = env.FRONTEND_URL
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (env.NODE_ENV !== 'production') {
    configured.push('http://localhost:5173', 'http://127.0.0.1:5173');
  }
  return new Set(configured);
}

export function createApiApp() {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = getAllowedOrigins();

  app.use(
    helmet({
      crossOriginResourcePolicy: false,
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        // Allow server-to-server, curl, MCP clients without browser Origin header
        if (!origin) return callback(null, true);
        const normalized = origin.replace(/\/+$/, '');
        if (allowedOrigins.has(normalized)) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
      exposedHeaders: ['Mcp-Session-Id'],
      allowedHeaders: ['Content-Type', 'Authorization', 'Mcp-Session-Id', 'Mcp-Protocol-Version'],
    })
  );

  app.use(express.json({ limit: '2mb' }));

  if (env.NODE_ENV !== 'test') {
    app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
  }

  app.get('/health', async (_req, res) => {
    const dbConnected = await pingDB();
    res.status(200).json({
      status: 'ok',
      service: 'twiggy-genie-api',
      environment: env.NODE_ENV,
      database: dbConnected ? 'connected' : 'disconnected',
      aiProvider: env.AI_PROVIDER,
      mcpEndpoint: '/mcp',
      uptimeSeconds: Math.round(process.uptime()),
    });
  });

  app.use('/api', apiLimiter);
  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/eval', authLimiter, evalRoutes);
  app.use('/api/restaurants', restaurantRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/chat', chatLimiter, chatRoutes);

  // Also mount remote MCP server on the main Express app (single-port Render support)
  mountMcpRoutes(app);

  app.use((_req, res) => {
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'API route not found' },
    });
  });

  app.use(errorHandler);
  return app;
}
