export const DISH_COLLECTION = 'Dish';

export const dishJsonSchema = {
  bsonType: 'object',
  required: ['_id', 'restaurantId', 'name', 'price', 'isVeg', 'vegType', 'isJainFriendly', 'allergens'],
  properties: {
    _id: { bsonType: 'string', minLength: 1 },
    restaurantId: { bsonType: 'string', minLength: 1 },
    name: { bsonType: 'string', minLength: 1 },
    category: { bsonType: 'string' },
    description: { bsonType: 'string' },
    price: { bsonType: 'number', minimum: 0 },
    isVeg: { bsonType: 'bool' },
    vegType: { enum: ['veg', 'egg', 'nonveg'] },
    isJainFriendly: { bsonType: 'bool' },
    spiceLevel: { bsonType: 'number', minimum: 0, maximum: 5 },
    allergens: { bsonType: 'array', items: { bsonType: 'string' } },
    prepTime: { bsonType: 'number', minimum: 1 },
    rating: { bsonType: 'number', minimum: 0, maximum: 5 },
    image: { bsonType: 'string' },
  },
};

export const dishIndexes = [
  { key: { restaurantId: 1 }, options: { name: 'idx_dish_restaurantId' } },
  { key: { vegType: 1 }, options: { name: 'idx_dish_vegType' } },
  { key: { isJainFriendly: 1 }, options: { name: 'idx_dish_isJainFriendly' } },
  { key: { rating: -1, price: 1, _id: 1 }, options: { name: 'idx_dish_rating_price_id' } },
];

export function buildDishDefaults(input) {
  return {
    _id: input.id ?? input._id,
    restaurantId: input.restaurantId,
    name: input.name,
    category: input.category ?? 'Mains & Specials',
    description: input.description ?? '',
    price: Number(input.price),
    isVeg: Boolean(input.isVeg),
    vegType: input.vegType,
    isJainFriendly: Boolean(input.isJainFriendly ?? false),
    spiceLevel: Number(input.spiceLevel ?? 2),
    allergens: Array.isArray(input.allergens) ? input.allergens : [],
    prepTime: Number(input.prepTime ?? 20),
    rating: Number(input.rating ?? 4.0),
    image: input.image ?? '',
  };
}
