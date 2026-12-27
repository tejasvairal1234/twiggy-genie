import { env } from '../config/env.js';
import { OrderModel } from '../models/order.model.js';
import { emitOrderUpdate } from './sse.service.js';

export const ORDER_TRANSITIONS = {
  PLACED: 'ACCEPTED',
  ACCEPTED: 'PREPARING',
  PREPARING: 'OUT_FOR_DELIVERY',
  OUT_FOR_DELIVERY: 'DELIVERED',
};

const activeTimers = new Map();

export function stopOrderSimulation(orderId) {
  const timer = activeTimers.get(orderId);
  if (timer) {
    clearTimeout(timer);
    activeTimers.delete(orderId);
  }
}

export async function advanceOrderStatus(orderId, expectedStatus) {
  const nextStatus = ORDER_TRANSITIONS[expectedStatus];
  if (!nextStatus) {
    stopOrderSimulation(orderId);
    return null;
  }

  const current = await OrderModel.findById(orderId);
  if (!current || current.status !== expectedStatus || current.status === 'CANCELLED') {
    stopOrderSimulation(orderId);
    return null;
  }

  const history = Array.isArray(current.statusHistory) ? [...current.statusHistory] : [];
  history.push({
    status: nextStatus,
    timestamp: new Date().toISOString(),
  });

  const remainingEtaMap = {
    ACCEPTED: Math.max(15, current.estimatedMinutes - 3),
    PREPARING: Math.max(10, current.estimatedMinutes - 8),
    OUT_FOR_DELIVERY: Math.max(5, Math.round(current.estimatedMinutes * 0.35)),
    DELIVERED: 0,
  };

  const updated = await OrderModel.updateStatusIfMatches({
    id: orderId,
    allowedStatuses: expectedStatus,
    patch: {
      status: nextStatus,
      estimatedMinutes: remainingEtaMap[nextStatus] ?? current.estimatedMinutes,
      statusHistory: history,
    },
  });

  if (!updated) {
    stopOrderSimulation(orderId);
    return null;
  }

  emitOrderUpdate(updated);
  if (ORDER_TRANSITIONS[updated.status]) {
    scheduleNextTransition(updated.id, updated.status);
  } else {
    stopOrderSimulation(updated.id);
  }
  return updated;
}

export function scheduleNextTransition(orderId, currentStatus, delayMs = env.ORDER_SIMULATOR_STEP_MS) {
  stopOrderSimulation(orderId);
  if (!ORDER_TRANSITIONS[currentStatus]) return;

  const timer = setTimeout(() => {
    advanceOrderStatus(orderId, currentStatus).catch((err) => {
      console.error(`Order simulator error for ${orderId}:`, err);
    });
  }, delayMs);

  if (typeof timer.unref === 'function') {
    timer.unref();
  }
  activeTimers.set(orderId, timer);
}

export function startOrderLifecycle(orderId, delayMs = env.ORDER_SIMULATOR_STEP_MS) {
  scheduleNextTransition(orderId, 'PLACED', delayMs);
}
