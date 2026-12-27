import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { startMcpServer } from './mcp/server.js';
import { seedTwiggyGenieDataset } from './services/seed.service.js';

try {
  await connectDB();
  await seedTwiggyGenieDataset();
} catch (err) {
  console.warn(`[Startup] Database initialization deferred (${err.message}).`);
}

startMcpServer(env.MCP_PORT);
