export const USER_COLLECTION = 'User';

export const userJsonSchema = {
  bsonType: 'object',
  required: ['name', 'email', 'passwordHash', 'city', 'address', 'diet', 'allergens', 'defaultBudget'],
  properties: {
    name: { bsonType: 'string', minLength: 1 },
    email: { bsonType: 'string', minLength: 3 },
    passwordHash: { bsonType: 'string', minLength: 1 },
    phone: { bsonType: ['string', 'null'] },
    city: { bsonType: 'string', minLength: 1 },
    address: { bsonType: 'string', minLength: 1 },
    lat: { bsonType: ['number', 'null'] },
    lng: { bsonType: ['number', 'null'] },
    diet: { enum: ['veg', 'jain', 'egg', 'nonveg'] },
    allergens: { bsonType: 'array', items: { bsonType: 'string' } },
    defaultBudget: { bsonType: 'number', minimum: 0 },
    favorites: { bsonType: 'array', items: { bsonType: 'string' } },
    isEvalUser: { bsonType: 'bool' },
    createdAt: { bsonType: 'date' },
    updatedAt: { bsonType: 'date' },
  },
};

export const userIndexes = [
  { key: { email: 1 }, options: { unique: true, name: 'idx_user_email_unique' } },
];

export function buildUserDefaults(input) {
  const now = new Date();
  return {
    name: input.name,
    email: input.email,
    passwordHash: input.passwordHash,
    phone: input.phone ?? null,
    city: input.city ?? 'Bengaluru',
    address: input.address ?? 'MG Road, Bengaluru',
    lat: input.lat ?? null,
    lng: input.lng ?? null,
    diet: input.diet ?? 'veg',
    allergens: Array.isArray(input.allergens) ? input.allergens : [],
    defaultBudget: Number(input.defaultBudget ?? 500),
    favorites: Array.isArray(input.favorites) ? input.favorites : [],
    isEvalUser: Boolean(input.isEvalUser ?? false),
    createdAt: input.createdAt ?? now,
    updatedAt: input.updatedAt ?? now,
  };
}
