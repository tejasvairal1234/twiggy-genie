import { createApiApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { seedTwiggyGenieDataset } from './services/seed.service.js';

await connectDB();
await seedTwiggyGenieDataset();

const app = createApiApp();
app.listen(env.PORT, () => {
  console.log(`Twiggy Genie REST API listening on port ${env.PORT}`);
});
