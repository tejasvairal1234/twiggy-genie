import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAndValidateDataset } from '../src/services/datasetParser.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATASET_DIR = path.resolve(__dirname, '../../twiggy_genie_v1');

test('Dataset parser loads and validates all 120 restaurants and 3000 dishes across JSON and CSV', async () => {
  const result = await loadAndValidateDataset(DATASET_DIR);

  assert.equal(result.stats.restaurantsJsonCount, 120);
  assert.equal(result.stats.restaurantsCsvCount, 120);
  assert.equal(result.stats.dishesJsonCount, 3000);
  assert.equal(result.stats.dishesCsvCount, 3000);
  assert.equal(result.restaurants.length, 120);
  assert.equal(result.dishes.length, 3000);

  const r001 = result.restaurants.find((r) => r.id === 'R001');
  assert.ok(r001);
  assert.equal(r001.city, 'Bengaluru');

  const d0001 = result.dishes.find((d) => d.id === 'D0001');
  assert.ok(d0001);
  assert.equal(d0001.restaurantId, 'R001');
  assert.equal(d0001.isVeg, true);
});
