import { badRequest } from '../utils/errors.js';
import { normalizeAllergen, normalizeAllergens, normalizeDiet } from '../utils/sanitize.js';

export const HIGH_VALUE_THRESHOLD_INR = 2000;
export const TAX_RATE = 0.05;
export const STANDARD_DELIVERY_FEE_INR = 35;
export const FREE_DELIVERY_MIN_SUBTOTAL_INR = 500;

const ALLERGEN_NAME_PATTERNS = {
  shellfish: /\b(prawn|prawns|shrimp|crab|lobster)\b/i,
  peanut: /\b(peanut|peanuts|groundnut|groundnuts)\b/i,
  tree_nut: /\b(cashew|cashews|almond|almonds|pistachio|walnut|kaju|badam)\b/i,
  dairy: /\b(paneer|cheese|butter|cream|malai|ghee|milk|lassi|kulfi|rabri|gulab jamun|rasmalai)\b/i,
  egg: /\b(egg|eggs|omelette|bhurji)\b/i,
  gluten: /\b(naan|roti|paratha|kulcha|noodles|pasta|bread|samosa|puri|bhatura|upma|halwa)\b/i,
  soy: /\b(soy|soya|manchurian|hakka)\b/i,
};

export function assertRestaurantOpen(restaurant) {
  if (!restaurant) {
    throw badRequest('Restaurant not found', 'RESTAURANT_NOT_FOUND');
  }
  if (!restaurant.isOpen) {
    throw badRequest(
      `Restaurant "${restaurant.name}" (${restaurant.id}) is currently closed and cannot accept orders.`,
      'RESTAURANT_CLOSED'
    );
  }
}

export function isDishAllowedForDiet(dish, rawDiet) {
  const diet = normalizeDiet(rawDiet);
  if (!dish) return false;
  const vegType = String(dish.vegType || (dish.isVeg ? 'veg' : 'nonveg')).toLowerCase();

  if (diet === 'jain') {
    return vegType === 'veg' && Boolean(dish.isJainFriendly);
  }
  if (diet === 'veg') {
    return vegType === 'veg' && Boolean(dish.isVeg);
  }
  if (diet === 'egg') {
    return vegType === 'veg' || vegType === 'egg';
  }
  if (diet === 'nonveg') {
    return vegType === 'veg' || vegType === 'egg' || vegType === 'nonveg';
  }
  return false;
}

export function assertDietCompatible(dish, rawDiet) {
  const diet = normalizeDiet(rawDiet);
  if (!isDishAllowedForDiet(dish, diet)) {
    throw badRequest(
      `Dish "${dish.name}" (${dish.vegType}${dish.isJainFriendly ? ', Jain-friendly' : ''}) violates your "${diet}" dietary preference.`,
      'DIET_VIOLATION',
      { dishId: dish.id, dishVegType: dish.vegType, userDiet: diet }
    );
  }
}

export function isDishSafeForAllergens(dish, rawUserAllergens) {
  // Fail closed if allergen metadata is missing or invalid
  if (!dish || !Array.isArray(dish.allergens)) {
    return { safe: false, reason: 'Allergen metadata missing (fail-closed)' };
  }

  const userAllergens = normalizeAllergens(rawUserAllergens || []);
  if (userAllergens.length === 0) {
    return { safe: true, matchedAllergens: [] };
  }

  const dishAllergens = new Set(dish.allergens.map(normalizeAllergen).filter(Boolean));
  const matched = userAllergens.filter((a) => dishAllergens.has(a));
  if (matched.length > 0) {
    return {
      safe: false,
      matchedAllergens: matched,
      reason: `Contains declared allergen(s): ${matched.join(', ')}`,
    };
  }

  // Secondary fail-closed check against dish name keywords
  const dishName = String(dish.name || '');
  for (const allergen of userAllergens) {
    const pattern = ALLERGEN_NAME_PATTERNS[allergen];
    const hit = pattern ? dishName.match(pattern) : null;
    if (hit) {
      return {
        safe: false,
        matchedAllergens: [allergen],
        reason: `Dish name "${dish.name}" indicates potential "${allergen}" ingredient ("${hit[0]}")`,
      };
    }
  }

  return { safe: true, matchedAllergens: [] };
}

export function assertAllergenSafe(dish, rawUserAllergens) {
  const check = isDishSafeForAllergens(dish, rawUserAllergens);
  if (!check.safe) {
    throw badRequest(
      `Dish "${dish.name}" blocked by allergen safety guardrail: ${check.reason}`,
      'ALLERGEN_VIOLATION',
      { dishId: dish.id, matchedAllergens: check.matchedAllergens || [] }
    );
  }
}

export function computeBill(items) {
  const subtotal = Math.round(
    items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0) * 100
  ) / 100;
  const taxes = Math.round(subtotal * TAX_RATE * 100) / 100;
  const deliveryFee =
    subtotal <= 0 ? 0 : subtotal >= FREE_DELIVERY_MIN_SUBTOTAL_INR ? 0 : STANDARD_DELIVERY_FEE_INR;
  const totalAmount = Math.round((subtotal + taxes + deliveryFee) * 100) / 100;

  return {
    subtotal,
    taxes,
    deliveryFee,
    totalAmount,
    requiresHighValueConfirmation: totalAmount > HIGH_VALUE_THRESHOLD_INR,
  };
}

export function validateOrderGuardrails({ restaurant, items, user, highValueConfirmed = false }) {
  assertRestaurantOpen(restaurant);

  if (!Array.isArray(items) || items.length === 0) {
    throw badRequest('Cart is empty. Add items before ordering.', 'EMPTY_CART');
  }

  for (const item of items) {
    const dish = item.dish ?? item;
    assertDietCompatible(dish, user.diet);
    assertAllergenSafe(dish, user.allergens);
  }

  const bill = computeBill(items);

  if (bill.requiresHighValueConfirmation && !highValueConfirmed) {
    throw badRequest(
      `Order total ₹${bill.totalAmount} exceeds ₹${HIGH_VALUE_THRESHOLD_INR}. Explicit additional high-value confirmation is required.`,
      'HIGH_VALUE_CONFIRMATION_REQUIRED',
      { totalAmount: bill.totalAmount, threshold: HIGH_VALUE_THRESHOLD_INR }
    );
  }

  return bill;
}
