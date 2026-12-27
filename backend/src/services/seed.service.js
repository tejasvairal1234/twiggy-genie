import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { DishModel } from '../models/dish.model.js';
import { RestaurantModel } from '../models/restaurant.model.js';
import { UserModel } from '../models/user.model.js';
import { loadAndValidateDataset } from './datasetParser.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_DATASET_DIR = path.resolve(__dirname, '../../../twiggy_genie_v1');

async function resolveDatasetDir() {
  const candidates = [
    process.env.DATASET_DIR,
    DEFAULT_DATASET_DIR,
    path.resolve(process.cwd(), 'twiggy_genie_v1'),
    path.resolve(process.cwd(), '../twiggy_genie_v1'),
  ].filter(Boolean);

  for (const dir of candidates) {
    try {
      await fs.access(dir);
      return dir;
    } catch {
      // Try next candidate
    }
  }
  throw new Error(`Could not locate twiggy_genie_v1 dataset directory in: ${candidates.join(', ')}`);
}

export async function seedTwiggyGenieDataset({ force = false } = {}) {
  const [existingRestaurants, existingDishes] = await Promise.all([
    RestaurantModel.count(),
    DishModel.count(),
  ]);

  if (!force && existingRestaurants >= 120 && existingDishes >= 3000) {
    return {
      seeded: false,
      restaurantsCount: existingRestaurants,
      dishesCount: existingDishes,
    };
  }

  const datasetDir = await resolveDatasetDir();
  const { restaurants, dishes, stats } = await loadAndValidateDataset(datasetDir);

  await RestaurantModel.bulkUpsert(restaurants);

  const BATCH_SIZE = 500;
  for (let i = 0; i < dishes.length; i += BATCH_SIZE) {
    await DishModel.bulkUpsert(dishes.slice(i, i + BATCH_SIZE));
  }

  const demoEmail = 'demo@twiggygenie.ai';
  const passwordHash = await bcrypt.hash('GenieDemo123!', 10);
  await UserModel.upsertByEmail(demoEmail, {
    name: 'Aarav Mehta',
    email: demoEmail,
    passwordHash,
    phone: '+91 98765 43210',
    city: 'Bengaluru',
    address: '100 Feet Road, Indiranagar, Bengaluru',
    lat: 12.9784,
    lng: 77.6408,
    diet: 'veg',
    allergens: ['peanut'],
    defaultBudget: 500,
    favorites: ['R001', 'R013'],
    isEvalUser: false,
  });

  console.log(
    `Loaded twiggy_genie_v1 dataset into MongoDB (${stats.uniqueRestaurants} restaurants, ${stats.uniqueDishes} dishes).`
  );

  return {
    seeded: true,
    restaurantsCount: stats.uniqueRestaurants,
    dishesCount: stats.uniqueDishes,
  };
}
