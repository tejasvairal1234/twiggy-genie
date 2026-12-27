import { ORDER_COLLECTION, ORDER_ITEM_COLLECTION } from '../schemas/order.schema.js';
import { getCollection, parseObjectIdOrNull, serializeDoc, serializeDocs } from './base.model.js';
import { RestaurantModel } from './restaurant.model.js';

export const OrderModel = {
  async createWithItems(orderInput, itemsPayload) {
    const orderCol = await getCollection(ORDER_COLLECTION);
    const itemCol = await getCollection(ORDER_ITEM_COLLECTION);
    const now = new Date();

    const orderDoc = {
      userId: parseObjectIdOrNull(orderInput.userId),
      restaurantId: orderInput.restaurantId,
      status: orderInput.status || 'PLACED',
      subtotal: Number(orderInput.subtotal),
      taxes: Number(orderInput.taxes),
      deliveryFee: Number(orderInput.deliveryFee),
      totalAmount: Number(orderInput.totalAmount),
      confirmationId: orderInput.confirmationId,
      deliveryAddress: orderInput.deliveryAddress,
      estimatedMinutes: Number(orderInput.estimatedMinutes ?? 30),
      statusHistory: orderInput.statusHistory || [],
      createdAt: now,
      updatedAt: now,
    };

    const insertRes = await orderCol.insertOne(orderDoc);
    const orderId = insertRes.insertedId;

    let createdItems = [];
    if (itemsPayload?.length) {
      const itemDocs = itemsPayload.map((item) => ({
        orderId,
        dishId: item.dishId,
        name: item.name,
        quantity: Number(item.quantity),
        price: Number(item.price),
      }));
      const itemsRes = await itemCol.insertMany(itemDocs);
      createdItems = itemDocs.map((doc, idx) =>
        serializeDoc({ _id: itemsRes.insertedIds[idx], ...doc })
      );
    }

    const restaurant = await RestaurantModel.findById(orderDoc.restaurantId);
    return {
      ...serializeDoc({ _id: orderId, ...orderDoc }),
      restaurant,
      items: createdItems,
    };
  },

  async findById(id) {
    const objId = parseObjectIdOrNull(id);
    if (!objId) return null;
    const orderCol = await getCollection(ORDER_COLLECTION);
    const doc = await orderCol.findOne({ _id: objId });
    if (!doc) return null;

    const itemCol = await getCollection(ORDER_ITEM_COLLECTION);
    const [items, restaurant] = await Promise.all([
      itemCol.find({ orderId: objId }).toArray(),
      RestaurantModel.findById(doc.restaurantId),
    ]);

    return {
      ...serializeDoc(doc),
      restaurant,
      items: serializeDocs(items),
    };
  },

  async findOne(filter) {
    const col = await getCollection(ORDER_COLLECTION);
    return serializeDoc(await col.findOne(filter));
  },

  async findManyByUserId(userId) {
    const userObjId = parseObjectIdOrNull(userId);
    if (!userObjId) return [];
    const orderCol = await getCollection(ORDER_COLLECTION);
    const itemCol = await getCollection(ORDER_ITEM_COLLECTION);

    const orders = await orderCol
      .find({ userId: userObjId })
      .sort({ createdAt: -1 })
      .toArray();
    if (orders.length === 0) return [];

    const orderIds = orders.map((o) => o._id);
    const restaurantIds = [...new Set(orders.map((o) => o.restaurantId))];

    const [allItems, restaurants] = await Promise.all([
      itemCol.find({ orderId: { $in: orderIds } }).toArray(),
      RestaurantModel.findByIds(restaurantIds),
    ]);

    const itemsByOrder = new Map();
    for (const item of serializeDocs(allItems)) {
      if (!itemsByOrder.has(item.orderId)) itemsByOrder.set(item.orderId, []);
      itemsByOrder.get(item.orderId).push(item);
    }

    const restaurantMap = new Map(
      restaurants.map((r) => [
        r.id,
        { id: r.id, name: r.name, cuisine: r.cuisine, city: r.city, image: r.image },
      ])
    );

    return serializeDocs(orders).map((o) => ({
      ...o,
      restaurant: restaurantMap.get(o.restaurantId) || null,
      items: itemsByOrder.get(o.id) || [],
    }));
  },

  async updateStatusIfMatches({ id, userId = null, allowedStatuses, patch }) {
    const objId = parseObjectIdOrNull(id);
    if (!objId) return null;

    const filter = {
      _id: objId,
      status: Array.isArray(allowedStatuses) ? { $in: allowedStatuses } : allowedStatuses,
    };
    if (userId) {
      filter.userId = parseObjectIdOrNull(userId);
    }

    const orderCol = await getCollection(ORDER_COLLECTION);
    const res = await orderCol.findOneAndUpdate(
      filter,
      { $set: { ...patch, updatedAt: new Date() } },
      { returnDocument: 'after' }
    );
    return serializeDoc(res);
  },

  async delete(id) {
    const objId = parseObjectIdOrNull(id);
    if (!objId) return false;
    const orderCol = await getCollection(ORDER_COLLECTION);
    const itemCol = await getCollection(ORDER_ITEM_COLLECTION);
    await itemCol.deleteMany({ orderId: objId });
    const res = await orderCol.deleteOne({ _id: objId });
    return res.deletedCount === 1;
  },
};
