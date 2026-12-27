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
        // Non-fatal if user lacks collMod privilege on managed MongoDB
        console.warn(`Schema collMod notice for ${def.name}:`, err.message);
      }
    }

    const col = db.collection(def.name);
    for (const idx of def.indexes) {
      await col.createIndex(idx.key, idx.options);
    }
  }
}
