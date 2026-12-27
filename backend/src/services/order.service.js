import crypto from 'node:crypto';
import { CartModel } from '../models/cart.model.js';
import { OrderModel } from '../models/order.model.js';
import { OrderConfirmationModel } from '../models/orderConfirmation.model.js';
import { UserModel } from '../models/user.model.js';
import { badRequest, conflict, forbidden, notFound } from '../utils/errors.js';
import { estimateDeliveryEtaMinutes } from '../utils/geo.js';
import { getOrCreateCartRecord } from './cart.service.js';
import {
  HIGH_VALUE_THRESHOLD_INR,
  validateOrderGuardrails,
} from './guardrails.service.js';
import { startOrderLifecycle, stopOrderSimulation } from './simulator.service.js';
import { emitOrderUpdate } from './sse.service.js';

const CONFIRMATION_TTL_MS = 10 * 60 * 1000;
const CANCELLABLE_STATUSES = new Set(['PLACED', 'ACCEPTED']);

export async function previewOrder(userId, { cartId } = {}) {
  const user = await UserModel.findById(userId);
  if (!user) throw notFound('User not found', 'USER_NOT_FOUND');

  const cart = await getOrCreateCartRecord(userId);
  if (cartId && cart.id !== cartId) {
    throw forbidden('Cart does not belong to the authenticated user', 'CART_OWNERSHIP_ERROR');
  }

  if (!cart.items.length || !cart.restaurant) {
    throw badRequest('Your cart is empty. Add dishes before previewing an order.', 'EMPTY_CART');
  }

  const bill = validateOrderGuardrails({
    restaurant: cart.restaurant,
    items: cart.items,
    user,
    highValueConfirmed: true,
  });

  const itemizedBill = cart.items.map((item) => ({
    dishId: item.dishId,
    name: item.dish.name,
    quantity: item.quantity,
    unitPrice: item.price,
    subtotal: Math.round(item.price * item.quantity * 100) / 100,
    vegType: item.dish.vegType,
    isJainFriendly: item.dish.isJainFriendly,
    allergens: item.dish.allergens,
  }));

  const confirmationId = `conf_${crypto.randomBytes(24).toString('base64url')}`;
  const expiresAt = new Date(Date.now() + CONFIRMATION_TTL_MS);

  await OrderConfirmationModel.create({
    confirmationId,
    userId,
    cartId: cart.id,
    cartVersion: cart.version,
    restaurantId: cart.restaurant.id,
    subtotal: bill.subtotal,
    taxes: bill.taxes,
    deliveryFee: bill.deliveryFee,
    totalAmount: bill.totalAmount,
    requiresHighValueConfirmation: bill.totalAmount > HIGH_VALUE_THRESHOLD_INR,
    itemizedSnapshot: itemizedBill,
    expiresAt,
  });

  const exceedsUserBudget =
    typeof user.defaultBudget === 'number' &&
    user.defaultBudget > 0 &&
    bill.totalAmount > user.defaultBudget;

  return {
    confirmationId,
    expiresAt: expiresAt.toISOString(),
    cartId: cart.id,
    cartVersion: cart.version,
    restaurant: {
      id: cart.restaurant.id,
      name: cart.restaurant.name,
      city: cart.restaurant.city,
    },
    itemizedBill,
    subtotal: bill.subtotal,
    taxes: bill.taxes,
    deliveryFee: bill.deliveryFee,
    totalAmount: bill.totalAmount,
    requiresHighValueConfirmation: bill.totalAmount > HIGH_VALUE_THRESHOLD_INR,
    exceedsUserBudget,
    userBudget: user.defaultBudget,
  };
}

export async function confirmOrder(
  userId,
  { confirmationId, highValueConfirmed = false, deliveryAddress }
) {
  if (!confirmationId || typeof confirmationId !== 'string') {
    throw badRequest('confirmationId is required', 'MISSING_CONFIRMATION_ID');
  }

  const confirmation = await OrderConfirmationModel.findByConfirmationId(confirmationId);

  if (!confirmation) {
    throw badRequest('Invalid confirmation ID. Please preview your order first.', 'INVALID_CONFIRMATION_ID');
  }

  if (confirmation.userId !== userId) {
    throw forbidden('Confirmation ID does not belong to the authenticated user', 'CONFIRMATION_OWNERSHIP_ERROR');
  }

  if (confirmation.consumedAt !== null) {
    throw conflict('This order confirmation has already been used.', 'CONFIRMATION_REPLAYED');
  }

  const now = new Date();
  if (new Date(confirmation.expiresAt) <= now) {
    throw badRequest('Order confirmation has expired. Please preview your order again.', 'CONFIRMATION_EXPIRED');
  }

  const [user, cart] = await Promise.all([
    UserModel.findById(userId),
    getOrCreateCartRecord(userId),
  ]);

  if (!user) throw notFound('User not found', 'USER_NOT_FOUND');

  if (cart.id !== confirmation.cartId || cart.version !== confirmation.cartVersion) {
    throw conflict(
      'Your cart was modified after the order preview. Please preview your order again.',
      'CART_MODIFIED_AFTER_PREVIEW'
    );
  }

  if (!cart.items.length || !cart.restaurant) {
    throw badRequest('Cart is empty.', 'EMPTY_CART');
  }

  // Re-enforce ALL guardrails (restaurant open, diet, allergens, high-value > 2000)
  const bill = validateOrderGuardrails({
    restaurant: cart.restaurant,
    items: cart.items,
    user,
    highValueConfirmed: Boolean(highValueConfirmed),
  });

  const maxPrep = Math.max(...cart.items.map((i) => i.dish.prepTime || 20));
  const estimatedMinutes = estimateDeliveryEtaMinutes(cart.restaurant, user, maxPrep);
  const resolvedAddress =
    typeof deliveryAddress === 'string' && deliveryAddress.trim()
      ? deliveryAddress.trim()
      : user.address;

  // Atomic single-document conditional consumption (prevents replay/race conditions)
  const consumed = await OrderConfirmationModel.consumeAtomically({
    id: confirmation.id,
    userId,
    now,
  });

  if (!consumed) {
    throw conflict(
      'Confirmation ID could not be atomically consumed (already used or expired).',
      'CONFIRMATION_REPLAYED'
    );
  }

  const initialHistory = [
    {
      status: 'PLACED',
      timestamp: now.toISOString(),
    },
  ];

  const orderItemsPayload = cart.items.map((item) => ({
    dishId: item.dishId,
    name: item.dish.name,
    quantity: item.quantity,
    price: item.price,
  }));

  const order = await OrderModel.createWithItems(
    {
      userId,
      restaurantId: cart.restaurant.id,
      status: 'PLACED',
      subtotal: bill.subtotal,
      taxes: bill.taxes,
      deliveryFee: bill.deliveryFee,
      totalAmount: bill.totalAmount,
      confirmationId: confirmation.confirmationId,
      deliveryAddress: resolvedAddress,
      estimatedMinutes,
      statusHistory: initialHistory,
    },
    orderItemsPayload
  );

  await CartModel.deleteItemsByCartId(cart.id);
  await CartModel.update(cart.id, { restaurantId: null }, true);

  startOrderLifecycle(order.id);
  return order;
}

export async function listOrders(userId) {
  return OrderModel.findManyByUserId(userId);
}

export async function getOrderById(userId, orderId) {
  const order = await OrderModel.findById(orderId);
  if (!order) throw notFound('Order not found', 'ORDER_NOT_FOUND');
  if (order.userId !== userId) {
    throw forbidden('You do not have access to this order', 'ORDER_OWNERSHIP_ERROR');
  }
  return order;
}

export async function cancelOrder(userId, orderId) {
  const order = await getOrderById(userId, orderId);

  if (order.status === 'CANCELLED') {
    throw conflict('Order is already cancelled', 'ORDER_ALREADY_CANCELLED');
  }
  if (!CANCELLABLE_STATUSES.has(order.status)) {
    throw conflict(
      `Order cannot be cancelled once it is "${order.status}".`,
      'ORDER_NOT_CANCELLABLE'
    );
  }

  stopOrderSimulation(order.id);

  const history = Array.isArray(order.statusHistory) ? [...order.statusHistory] : [];
  history.push({
    status: 'CANCELLED',
    timestamp: new Date().toISOString(),
  });

  const updatedRaw = await OrderModel.updateStatusIfMatches({
    id: order.id,
    userId,
    allowedStatuses: Array.from(CANCELLABLE_STATUSES),
    patch: {
      status: 'CANCELLED',
      estimatedMinutes: 0,
      statusHistory: history,
    },
  });

  if (!updatedRaw) {
    throw conflict('Order transitioned before cancellation could complete.', 'ORDER_NOT_CANCELLABLE');
  }

  const updated = await getOrderById(userId, order.id);
  emitOrderUpdate(updated);
  return updated;
}
