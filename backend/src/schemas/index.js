import {
  CART_COLLECTION,
  CART_ITEM_COLLECTION,
  cartIndexes,
  cartItemIndexes,
  cartItemJsonSchema,
  cartJsonSchema,
} from './cart.schema.js';
import {
  CONVERSATION_COLLECTION,
  conversationIndexes,
  conversationJsonSchema,
} from './conversation.schema.js';
import { DISH_COLLECTION, dishIndexes, dishJsonSchema } from './dish.schema.js';
import {
  ORDER_COLLECTION,
  ORDER_ITEM_COLLECTION,
  orderIndexes,
  orderItemIndexes,
  orderItemJsonSchema,
  orderJsonSchema,
} from './order.schema.js';
import {
  ORDER_CONFIRMATION_COLLECTION,
  orderConfirmationIndexes,
  orderConfirmationJsonSchema,
} from './orderConfirmation.schema.js';
import {
  RESTAURANT_COLLECTION,
  restaurantIndexes,
  restaurantJsonSchema,
} from './restaurant.schema.js';
import { USER_COLLECTION, userIndexes, userJsonSchema } from './user.schema.js';

export const COLLECTION_DEFINITIONS = [
  { name: USER_COLLECTION, jsonSchema: userJsonSchema, indexes: userIndexes },
  { name: RESTAURANT_COLLECTION, jsonSchema: restaurantJsonSchema, indexes: restaurantIndexes },
  { name: DISH_COLLECTION, jsonSchema: dishJsonSchema, indexes: dishIndexes },
  { name: CART_COLLECTION, jsonSchema: cartJsonSchema, indexes: cartIndexes },
  { name: CART_ITEM_COLLECTION, jsonSchema: cartItemJsonSchema, indexes: cartItemIndexes },
  {
    name: ORDER_CONFIRMATION_COLLECTION,
    jsonSchema: orderConfirmationJsonSchema,
    indexes: orderConfirmationIndexes,
  },
  { name: ORDER_COLLECTION, jsonSchema: orderJsonSchema, indexes: orderIndexes },
  { name: ORDER_ITEM_COLLECTION, jsonSchema: orderItemJsonSchema, indexes: orderItemIndexes },
  {
    name: CONVERSATION_COLLECTION,
    jsonSchema: conversationJsonSchema,
    indexes: conversationIndexes,
  },
];

function sameIndexKey(a, b) {
  const keysA = Object.entries(a || {});
  const keysB = Object.entries(b || {});
  if (keysA.length !== keysB.length) return false;
  return keysA.every(([k, v], i) => keysB[i][0] === k && keysB[i][1] === v);
}

export async function applySchemasAndIndexes(db) {
  const existingCollections = await db.listCollections({}, { nameOnly: true }).toArray();
  const existingNames = new Set(existingCollections.map((c) => c.name));

  for (const def of COLLECTION_DEFINITIONS) {
    const validator = { $jsonSchema: def.jsonSchema };

    if (!existingNames.has(def.name)) {
      await db.createCollection(def.name, {
        validator,
        validationLevel: 'moderate',
        validationAction: 'error',
      });
    } else {
      try {
        await db.command({
          collMod: def.name,
          validator,
          validationLevel: 'moderate',
          validationAction: 'error',
        });
      } catch (err) {
        console.warn(`Schema collMod notice for ${def.name}:`, err.message);
      }
    }

    const col = db.collection(def.name);
    let existingIndexes = [];
    try {
      existingIndexes = await col.indexes();
    } catch {
      existingIndexes = [];
    }

    for (const idx of def.indexes) {
      const alreadyExists = existingIndexes.some((ex) => sameIndexKey(ex.key, idx.key));
      if (alreadyExists) continue;

      try {
        await col.createIndex(idx.key, idx.options);
      } catch (err) {
        // Ignore index name/options conflicts if an equivalent index already exists
        if (err?.code === 85 || err?.code === 86) {
          console.warn(`Index notice for ${def.name} (${idx.options?.name}):`, err.message);
        } else {
          throw err;
        }
      }
    }
  }
}
