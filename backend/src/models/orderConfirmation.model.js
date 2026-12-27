import { ORDER_CONFIRMATION_COLLECTION } from '../schemas/orderConfirmation.schema.js';
import { getCollection, parseObjectIdOrNull, serializeDoc } from './base.model.js';

export const OrderConfirmationModel = {
  async create(input) {
    const col = await getCollection(ORDER_CONFIRMATION_COLLECTION);
    const doc = {
      confirmationId: input.confirmationId,
      userId: parseObjectIdOrNull(input.userId),
      cartId: parseObjectIdOrNull(input.cartId),
      cartVersion: Number(input.cartVersion),
      restaurantId: input.restaurantId,
      subtotal: Number(input.subtotal),
      taxes: Number(input.taxes),
      deliveryFee: Number(input.deliveryFee),
      totalAmount: Number(input.totalAmount),
      requiresHighValueConfirmation: Boolean(input.requiresHighValueConfirmation),
      itemizedSnapshot: input.itemizedSnapshot || [],
      expiresAt: input.expiresAt,
      consumedAt: null,
      createdAt: new Date(),
    };
    const res = await col.insertOne(doc);
    return serializeDoc({ _id: res.insertedId, ...doc });
  },

  async findById(id) {
    const objId = parseObjectIdOrNull(id);
    if (!objId) return null;
    const col = await getCollection(ORDER_CONFIRMATION_COLLECTION);
    return serializeDoc(await col.findOne({ _id: objId }));
  },

  async findOne(filter) {
    const col = await getCollection(ORDER_CONFIRMATION_COLLECTION);
    return serializeDoc(await col.findOne(filter));
  },

  async findByConfirmationId(confirmationId) {
    return this.findOne({ confirmationId });
  },

  async consumeAtomically({ id, userId, now }) {
    const objId = parseObjectIdOrNull(id);
    const userObjId = parseObjectIdOrNull(userId);
    if (!objId || !userObjId) return null;

    const col = await getCollection(ORDER_CONFIRMATION_COLLECTION);
    const res = await col.findOneAndUpdate(
      {
        _id: objId,
        userId: userObjId,
        consumedAt: null,
        expiresAt: { $gt: now },
      },
      {
        $set: { consumedAt: now },
      },
      { returnDocument: 'after' }
    );
    return serializeDoc(res);
  },

  async delete(id) {
    const objId = parseObjectIdOrNull(id);
    if (!objId) return false;
    const col = await getCollection(ORDER_CONFIRMATION_COLLECTION);
    const res = await col.deleteOne({ _id: objId });
    return res.deletedCount === 1;
  },
};
