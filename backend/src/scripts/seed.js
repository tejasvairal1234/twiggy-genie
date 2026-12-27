import { closeDB, connectDB } from '../config/db.js';
import { seedTwiggyGenieDataset } from '../services/seed.service.js';

async function runSeed() {
  await connectDB();
  const result = await seedTwiggyGenieDataset({ force: true });
  console.log('Seed completed successfully:', result);
}

runSeed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDB();
  });
