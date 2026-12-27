const CUISINE_IMAGES = {
  'South Indian': 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=900&q=80',
  Chinese: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=900&q=80',
  Biryani: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=80',
  'Street Food': 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=80',
  Healthy: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=80',
  Desserts: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=900&q=80',
  'North Indian': 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=900&q=80',
  Seafood: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=900&q=80',
};

const DISH_KEYWORD_IMAGES = [
  [/dosa|idli|vada|upma|uttapam/i, 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=80'],
  [/biryani|pulao|rice/i, 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80'],
  [/noodles|manchurian|hakka|chilli|schezwan|fried rice/i, 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=800&q=80'],
  [/paneer|tikka|masala|dal|butter|korma|curry|naan|roti/i, 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=800&q=80'],
  [/prawn|fish|crab|seafood|calamari/i, 'https://images.unsplash.com/photo-1559737558-2f5a35f4523b?auto=format&fit=crop&w=800&q=80'],
  [/salad|bowl|quinoa|smoothie|oats|grill/i, 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80'],
  [/gulab|kulfi|halwa|rasmalai|jalebi|brownie|cake|ice cream|kheer|dessert/i, 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=800&q=80'],
  [/chaat|samosa|pav|bhaji|bhel|pani puri|vada pav|kachori/i, 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=800&q=80'],
];

export function getRestaurantImage(cuisine) {
  return CUISINE_IMAGES[cuisine] || CUISINE_IMAGES['North Indian'];
}

export function getDishImage(dishName, cuisine) {
  for (const [pattern, url] of DISH_KEYWORD_IMAGES) {
    if (pattern.test(dishName)) return url;
  }
  return getRestaurantImage(cuisine);
}

export function inferDishCategory(dishName, cuisine) {
  const lower = String(dishName || '').toLowerCase();
  if (/combo/i.test(lower)) return 'Combos';
  if (/gulab|kulfi|halwa|rasmalai|jalebi|kheer|brownie|cake|ice cream|payasam|laddu|barfi/i.test(lower) || cuisine === 'Desserts') {
    return 'Desserts';
  }
  if (/biryani|pulao|rice/i.test(lower)) return 'Rice & Biryani';
  if (/noodles|manchurian|schezwan|chilli/i.test(lower)) return 'Indo-Chinese';
  if (/dosa|idli|vada|upma|uttapam/i.test(lower)) return 'South Indian Classics';
  if (/chaat|samosa|vada pav|pav bhaji|bhel|pani puri|kachori|tikki/i.test(lower)) return 'Street Food & Starters';
  if (/salad|bowl|quinoa|soup|smoothie/i.test(lower)) return 'Healthy Bowls';
  return 'Mains & Specials';
}
