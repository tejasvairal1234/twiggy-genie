export const RESTAURANT_COLLECTION = 'Restaurant';

export const restaurantJsonSchema = {
  bsonType: 'object',
  required: ['_id', 'name', 'cuisine', 'rating', 'city', 'lat', 'lng', 'openingHours', 'isOpen'],
  properties: {
    _id: { bsonType: 'string', minLength: 1 },
    name: { bsonType: 'string', minLength: 1 },
    description: { bsonType: 'string' },
    cuisine: { bsonType: 'string', minLength: 1 },
    rating: { bsonType: 'number', minimum: 0, maximum: 5 },
    city: { bsonType: 'string', minLength: 1 },
    location: { bsonType: 'string' },
    lat: { bsonType: 'number' },
    lng: { bsonType: 'number' },
    openingHours: { bsonType: 'string' },
    isOpen: { bsonType: 'bool' },
    priceBand: { bsonType: 'number', minimum: 1, maximum: 4 },
    image: { bsonType: 'string' },
  },
};

export const restaurantIndexes = [
  { key: { city: 1 }, options: { name: 'idx_restaurant_city' } },
  { key: { cuisine: 1 }, options: { name: 'idx_restaurant_cuisine' } },
  { key: { isOpen: 1 }, options: { name: 'idx_restaurant_isOpen' } },
];

export function buildRestaurantDefaults(input) {
  return {
    _id: input.id ?? input._id,
    name: input.name,
    description: input.description ?? '',
    cuisine: input.cuisine,
    rating: Number(input.rating ?? 4.0),
    city: input.city,
    location: input.location ?? input.city,
    lat: Number(input.lat),
    lng: Number(input.lng),
    openingHours: input.openingHours ?? '10:00-23:00',
    isOpen: input.isOpen !== undefined ? Boolean(input.isOpen) : true,
    priceBand: Number(input.priceBand ?? 2),
    image: input.image ?? '',
  };
}
