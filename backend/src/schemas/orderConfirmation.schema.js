export const ORDER_CONFIRMATION_COLLECTION = 'OrderConfirmation';

export const orderConfirmationJsonSchema = {
  bsonType: 'object',
  required: [
    'confirmationId',
    'userId',
    'cartId',
    'cartVersion',
    'restaurantId',
    'subtotal',
    'taxes',
    'deliveryFee',
    'totalAmount',
    'expiresAt',
    'createdAt',
  ],
  properties: {
    confirmationId: { bsonType: 'string', minLength: 1 },
    userId: { bsonType: 'objectId' },
    cartId: { bsonType: 'objectId' },
    cartVersion: { bsonType: 'number', minimum: 1 },
    restaurantId: { bsonType: 'string', minLength: 1 },
    subtotal: { bsonType: 'number', minimum: 0 },
    taxes: { bsonType: 'number', minimum: 0 },
    deliveryFee: { bsonType: 'number', minimum: 0 },
    totalAmount: { bsonType: 'number', minimum: 0 },
    requiresHighValueConfirmation: { bsonType: 'bool' },
    itemizedSnapshot: { bsonType: 'array' },
    expiresAt: { bsonType: 'date' },
    consumedAt: { bsonType: ['date', 'null'] },
    createdAt: { bsonType: 'date' },
  },
};

export const orderConfirmationIndexes = [
  {
    key: { confirmationId: 1 },
    options: { unique: true, name: 'idx_orderConfirmation_confirmationId_unique' },
  },
  { key: { userId: 1 }, options: { name: 'idx_orderConfirmation_userId' } },
];
