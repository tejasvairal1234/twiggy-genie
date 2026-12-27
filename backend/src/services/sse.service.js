const orderSubscribers = new Map();

export function addOrderStreamSubscriber(orderId, userId, res) {
  if (!orderSubscribers.has(orderId)) {
    orderSubscribers.set(orderId, new Set());
  }
  const entry = { userId, res };
  orderSubscribers.get(orderId).add(entry);

  return () => {
    const set = orderSubscribers.get(orderId);
    if (!set) return;
    set.delete(entry);
    if (set.size === 0) {
      orderSubscribers.delete(orderId);
    }
  };
}

export function emitOrderUpdate(order) {
  const set = orderSubscribers.get(order.id);
  if (!set || set.size === 0) return;

  const payload = JSON.stringify({
    type: 'order_status',
    order: {
      id: order.id,
      status: order.status,
      estimatedMinutes: order.estimatedMinutes,
      statusHistory: order.statusHistory,
      updatedAt: order.updatedAt,
    },
  });

  for (const subscriber of set) {
    if (subscriber.userId === order.userId) {
      try {
        subscriber.res.write(`event: order_status\ndata: ${payload}\n\n`);
      } catch {
        // Ignore broken pipes; cleanup runs on req.close
      }
    }
  }
}
