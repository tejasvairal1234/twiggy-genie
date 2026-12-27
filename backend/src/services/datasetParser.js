import fs from 'node:fs/promises';
import path from 'node:path';
import { parse } from 'csv-parse/sync';
import { z } from 'zod';
import { getDishImage, getRestaurantImage, inferDishCategory } from '../utils/foodImages.js';
import { normalizeAllergens } from '../utils/sanitize.js';

export const rawRestaurantSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  city: z.string().min(1),
  cuisine: z.string().min(1),
  description: z.string().optional().default(''),
  lat: z.coerce.number().finite(),
  lng: z.coerce.number().finite(),
  rating: z.coerce.number().min(0).max(5),
  open_hours: z.string().optional().default('10:00-23:00'),
  is_open: z.union([
    z.boolean(),
    z.string().transform((v) => v.trim().toLowerCase() === 'true'),
  ]),
  price_band: z.coerce.number().int().min(1).max(4).default(2),
});

export const rawDishSchema = z.object({
  id: z.string().min(1),
  restaurant_id: z.string().min(1),
  name: z.string().min(1),
  veg_type: z.enum(['veg', 'egg', 'nonveg']),
  jain_friendly: z.union([
    z.boolean(),
    z.string().transform((v) => v.trim().toLowerCase() === 'true'),
  ]),
  spice_level: z.coerce.number().int().min(0).max(5).default(2),
  allergens: z.union([
    z.array(z.string()),
    z.string().transform((v) =>
      v
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean)
    ),
  ]).default([]),
  price: z.coerce.number().positive(),
  prep_minutes: z.coerce.number().int().positive().default(20),
  rating: z.coerce.number().min(0).max(5).default(4.0),
});

export async function loadAndValidateDataset(datasetDir) {
  const restaurantsJsonPath = path.join(datasetDir, 'restaurants.json');
  const restaurantsCsvPath = path.join(datasetDir, 'restaurants.csv');
  const dishesJsonPath = path.join(datasetDir, 'dishes.json');
  const dishesCsvPath = path.join(datasetDir, 'dishes.csv');

  const [rJsonRaw, rCsvRaw, dJsonRaw, dCsvRaw] = await Promise.all([
    fs.readFile(restaurantsJsonPath, 'utf8'),
    fs.readFile(restaurantsCsvPath, 'utf8'),
    fs.readFile(dishesJsonPath, 'utf8'),
    fs.readFile(dishesCsvPath, 'utf8'),
  ]);

  const restaurantsJson = JSON.parse(rJsonRaw);
  const restaurantsCsv = parse(rCsvRaw, { columns: true, skip_empty_lines: true });
  const dishesJson = JSON.parse(dJsonRaw);
  const dishesCsv = parse(dCsvRaw, { columns: true, skip_empty_lines: true });

  // Validate both JSON and CSV sources and merge/deduplicate by ID
  const restaurantMap = new Map();
  for (const record of [...restaurantsCsv, ...restaurantsJson]) {
    const parsed = rawRestaurantSchema.parse(record);
    restaurantMap.set(parsed.id, {
      id: parsed.id,
      name: parsed.name.trim(),
      description: parsed.description.trim() || `${parsed.cuisine} favourites in ${parsed.city}.`,
      cuisine: parsed.cuisine.trim(),
      rating: Number(parsed.rating),
      city: parsed.city.trim(),
      location: `${parsed.city.trim()} (${parsed.lat.toFixed(4)}, ${parsed.lng.toFixed(4)})`,
      lat: parsed.lat,
      lng: parsed.lng,
      openingHours: parsed.open_hours.trim(),
      isOpen: Boolean(parsed.is_open),
      priceBand: parsed.price_band,
      image: getRestaurantImage(parsed.cuisine.trim()),
    });
  }

  const dishMap = new Map();
  for (const record of [...dishesCsv, ...dishesJson]) {
    const parsed = rawDishSchema.parse(record);
    const parentRestaurant = restaurantMap.get(parsed.restaurant_id);
    if (!parentRestaurant) {
      throw new Error(
        `Orphan dish ${parsed.id} references unknown restaurant ${parsed.restaurant_id}`
      );
    }
    const allergens = normalizeAllergens(parsed.allergens);
    const vegType = parsed.veg_type;
    const isVeg = vegType === 'veg';
    const isJainFriendly = isVeg && Boolean(parsed.jain_friendly);
    const category = inferDishCategory(parsed.name, parentRestaurant.cuisine);

    dishMap.set(parsed.id, {
      id: parsed.id,
      restaurantId: parsed.restaurant_id,
      name: parsed.name.trim(),
      category,
      description: `${parsed.name.trim()} prepared fresh by ${parentRestaurant.name}. Spice ${parsed.spice_level}/5.${
        allergens.length ? ` Allergens: ${allergens.join(', ')}.` : ' No listed common allergens.'
      }`,
      price: Number(parsed.price),
      isVeg,
      vegType,
      isJainFriendly,
      spiceLevel: parsed.spice_level,
      allergens,
      prepTime: parsed.prep_minutes,
      rating: Number(parsed.rating),
      image: getDishImage(parsed.name.trim(), parentRestaurant.cuisine),
    });
  }

  return {
    restaurants: Array.from(restaurantMap.values()),
    dishes: Array.from(dishMap.values()),
    stats: {
      restaurantsJsonCount: restaurantsJson.length,
      restaurantsCsvCount: restaurantsCsv.length,
      dishesJsonCount: dishesJson.length,
      dishesCsvCount: dishesCsv.length,
      uniqueRestaurants: restaurantMap.size,
      uniqueDishes: dishMap.size,
    },
  };
}
