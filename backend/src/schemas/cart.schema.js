export const CART_COLLECTION = 'Cart';
export const CART_ITEM_COLLECTION = 'CartItem';

export const cartJsonSchema = {
  bsonType: 'object',
  required: ['userId', 'version', 'updatedAt'],
  properties: {
    userId: { bsonType: 'objectId' },
    restaurantId: { bsonType: ['string', 'null'] },
    version: { bsonType: 'number', minimum: 1 },
    updatedAt: { bsonType: 'date' },
  },
};

export const cartIndexes = [
  { key: { userId: 1 }, options: { unique: true, name: 'idx_cart_userId_unique' } },
];

export const cartItemJsonSchema = {
  bsonType: 'object',
  required: ['cartId', 'dishId', 'quantity', 'price'],
  properties: {
    cartId: { bsonType: 'objectId' },
    dishId: { bsonType: 'string', minLength: 1 },
    quantity: { bsonType: 'number', minimum: 1 },
    price: { bsonType: 'number', minimum: 0 },
  },
};

export const cartItemIndexes = [
  {
    key: { cartId: 1, dishId: 1 },
    options: { unique: true, name: 'idx_cartItem_cart_dish_unique' },
  },
];
