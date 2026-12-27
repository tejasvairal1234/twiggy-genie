export const ORDER_COLLECTION = 'Order';
export const ORDER_ITEM_COLLECTION = 'OrderItem';

export const orderJsonSchema = {
  bsonType: 'object',
  required: [
    'userId',
    'restaurantId',
    'status',
    'subtotal',
    'taxes',
    'deliveryFee',
    'totalAmount',
    'confirmationId',
    'deliveryAddress',
    'createdAt',
    'updatedAt',
  ],
  properties: {
    userId: { bsonType: 'objectId' },
    restaurantId: { bsonType: 'string', minLength: 1 },
    status: {
      enum: ['PLACED', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'],
    },
    subtotal: { bsonType: 'number', minimum: 0 },
    taxes: { bsonType: 'number', minimum: 0 },
    deliveryFee: { bsonType: 'number', minimum: 0 },
    totalAmount: { bsonType: 'number', minimum: 0 },
    confirmationId: { bsonType: 'string', minLength: 1 },
    deliveryAddress: { bsonType: 'string', minLength: 1 },
    estimatedMinutes: { bsonType: 'number', minimum: 0 },
    statusHistory: { bsonType: 'array' },
    createdAt: { bsonType: 'date' },
    updatedAt: { bsonType: 'date' },
  },
};

export const orderIndexes = [
  {
    key: { confirmationId: 1 },
    options: { unique: true, name: 'idx_order_confirmationId_unique' },
  },
  { key: { userId: 1 }, options: { name: 'idx_order_userId' } },
  { key: { status: 1 }, options: { name: 'idx_order_status' } },
];

export const orderItemJsonSchema = {
  bsonType: 'object',
  required: ['orderId', 'dishId', 'name', 'quantity', 'price'],
  properties: {
    orderId: { bsonType: 'objectId' },
    dishId: { bsonType: 'string', minLength: 1 },
    name: { bsonType: 'string', minLength: 1 },
    quantity: { bsonType: 'number', minimum: 1 },
    price: { bsonType: 'number', minimum: 0 },
  },
};

export const orderItemIndexes = [
  { key: { orderId: 1 }, options: { name: 'idx_orderItem_orderId' } },
];
