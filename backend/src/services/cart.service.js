import { CartModel } from '../models/cart.model.js';
import { DishModel } from '../models/dish.model.js';
import { RestaurantModel } from '../models/restaurant.model.js';
import { UserModel } from '../models/user.model.js';
import { badRequest, conflict, notFound } from '../utils/errors.js';
import {
  assertAllergenSafe,
  assertDietCompatible,
  assertRestaurantOpen,
  computeBill,
} from './guardrails.service.js';

function formatCart(cart) {
  if (!cart) {
    return {
      id: null,
      restaurantId: null,
      restaurant: null,
      version: 1,
      items: [],
      subtotal: 0,
      taxes: 0,
      deliveryFee: 0,
      totalAmount: 0,
      requiresHighValueConfirmation: false,
    };
  }

  const items = (cart.items || []).map((item) => ({
    id: item.id,
    dishId: item.dishId,
    name: item.dish.name,
    price: item.price,
    quantity: item.quantity,
    subtotal: Math.round(item.price * item.quantity * 100) / 100,
    isVeg: item.dish.isVeg,
    vegType: item.dish.vegType,
    isJainFriendly: item.dish.isJainFriendly,
    spiceLevel: item.dish.spiceLevel,
    allergens: item.dish.allergens,
    prepTime: item.dish.prepTime,
    image: item.dish.image,
  }));

  const bill = computeBill(items);

  return {
    id: cart.id,
    userId: cart.userId,
    restaurantId: cart.restaurantId,
    restaurant: cart.restaurant
      ? {
          id: cart.restaurant.id,
          name: cart.restaurant.name,
          city: cart.restaurant.city,
          cuisine: cart.restaurant.cuisine,
          isOpen: cart.restaurant.isOpen,
        }
      : null,
    version: cart.version,
    items,
    ...bill,
  };
}

export async function getOrCreateCartRecord(userId) {
  return CartModel.findOrCreateHydratedByUserId(userId);
}

export async function getCart(userId) {
  const cart = await getOrCreateCartRecord(userId);
  return formatCart(cart);
}

export async function addToCart(userId, { dishId, quantity = 1, replaceRestaurant = false }) {
  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
    throw badRequest('Quantity must be an integer between 1 and 50', 'INVALID_QUANTITY');
  }

  const [user, dish] = await Promise.all([
    UserModel.findById(userId),
    DishModel.findById(dishId),
  ]);

  if (!user) throw notFound('User not found', 'USER_NOT_FOUND');
  if (!dish) throw notFound(`Dish ${dishId} not found`, 'DISH_NOT_FOUND');

  const restaurant = await RestaurantModel.findById(dish.restaurantId);

  // Hard-coded guardrails enforced in backend
  assertRestaurantOpen(restaurant);
  assertDietCompatible(dish, user.diet);
  assertAllergenSafe(dish, user.allergens);

  const cart = await getOrCreateCartRecord(userId);

  if (cart.items.length > 0 && cart.restaurantId && cart.restaurantId !== dish.restaurantId) {
    if (!replaceRestaurant) {
      throw conflict(
        `Your cart currently contains items from "${cart.restaurant?.name || cart.restaurantId}". Clear your cart or confirm switching restaurants before adding dishes from "${restaurant.name}".`,
        'CART_RESTAURANT_MISMATCH',
        {
          currentRestaurantId: cart.restaurantId,
          requestedRestaurantId: dish.restaurantId,
        }
      );
    }
    await CartModel.deleteItemsByCartId(cart.id);
  }

  const existingItem =
    cart.restaurantId === dish.restaurantId
      ? cart.items.find((item) => item.dishId === dish.id)
      : null;

  if (existingItem) {
    await CartModel.updateItem(existingItem.id, {
      quantity: existingItem.quantity + qty,
      price: dish.price,
    });
  } else {
    await CartModel.addItem({
      cartId: cart.id,
      dishId: dish.id,
      quantity: qty,
      price: dish.price,
    });
  }

  await CartModel.update(cart.id, { restaurantId: dish.restaurantId }, true);
  return getCart(userId);
}

export async function updateCartItemQuantity(userId, itemId, quantity) {
  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty < 0 || qty > 50) {
    throw badRequest('Quantity must be an integer between 0 and 50', 'INVALID_QUANTITY');
  }

  const item = await CartModel.findItemById(itemId);
  if (!item || !item.cart || item.cart.userId !== userId) {
    throw notFound('Cart item not found', 'CART_ITEM_NOT_FOUND');
  }

  if (qty === 0) {
    return removeCartItem(userId, itemId);
  }

  await CartModel.updateItem(item.id, { quantity: qty });
  await CartModel.update(item.cartId, {}, true);
  return getCart(userId);
}

export async function removeCartItem(userId, itemId) {
  const item = await CartModel.findItemById(itemId);
  if (!item || !item.cart || item.cart.userId !== userId) {
    throw notFound('Cart item not found', 'CART_ITEM_NOT_FOUND');
  }

  await CartModel.deleteItem(item.id);

  const remainingCount = await CartModel.countItemsByCartId(item.cartId);
  await CartModel.update(
    item.cartId,
    { restaurantId: remainingCount === 0 ? null : item.cart.restaurantId },
    true
  );

  return getCart(userId);
}

export async function clearCart(userId) {
  const cart = await getOrCreateCartRecord(userId);
  await CartModel.deleteItemsByCartId(cart.id);
  await CartModel.update(cart.id, { restaurantId: null }, true);
  return getCart(userId);
}
