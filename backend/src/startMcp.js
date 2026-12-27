import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { startMcpServer } from './mcp/server.js';
import { seedTwiggyGenieDataset } from './services/seed.service.js';

await connectDB();
await seedTwiggyGenieDataset();

startMcpServer(env.MCP_PORT);
