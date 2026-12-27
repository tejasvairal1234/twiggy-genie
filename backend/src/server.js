import { createApiApp } from './app.js';
import { closeDB, connectDB } from './config/db.js';
import { env } from './config/env.js';
import { startMcpServer } from './mcp/server.js';
import { seedTwiggyGenieDataset } from './services/seed.service.js';

try {
  await connectDB();
  await seedTwiggyGenieDataset();
} catch (err) {
  console.warn(
    `[Startup] Database initialization deferred (${err.message}). Server will continue listening and reconnect on demand.`
  );
}

const apiApp = createApiApp();
const apiServer = apiApp.listen(env.PORT, () => {
  console.log(
    `Twiggy Genie server (${env.NODE_ENV}) listening on port ${env.PORT} (/api & /mcp)`
  );
});

let mcpServer = null;
if (env.NODE_ENV !== 'production' && env.MCP_PORT !== env.PORT) {
  mcpServer = startMcpServer(env.MCP_PORT);
}

async function shutdown(signal) {
  console.log(`Received ${signal}. Shutting down Twiggy Genie servers...`);
  apiServer.close();
  if (mcpServer) mcpServer.close();
  await closeDB();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Promise Rejection:', reason);
});
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  process.exit(1);
});
