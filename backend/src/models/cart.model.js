import { CART_COLLECTION, CART_ITEM_COLLECTION } from '../schemas/cart.schema.js';
import { getCollection, parseObjectIdOrNull, serializeDoc, serializeDocs } from './base.model.js';
import { DishModel } from './dish.model.js';
import { RestaurantModel } from './restaurant.model.js';

export const CartModel = {
  async findById(id) {
    const objectId = parseObjectIdOrNull(id);
    if (!objectId) return null;
    const col = await getCollection(CART_COLLECTION);
    return serializeDoc(await col.findOne({ _id: objectId }));
  },

  async findOne(filter) {
    const col = await getCollection(CART_COLLECTION);
    return serializeDoc(await col.findOne(filter));
  },

  async findByUserId(userId) {
    const userObjId = parseObjectIdOrNull(userId);
    if (!userObjId) return null;
    const col = await getCollection(CART_COLLECTION);
    return serializeDoc(await col.findOne({ userId: userObjId }));
  },

  async create(userId, restaurantId = null) {
    const userObjId = parseObjectIdOrNull(userId);
    const col = await getCollection(CART_COLLECTION);
    const doc = {
      userId: userObjId,
      restaurantId,
      version: 1,
      updatedAt: new Date(),
    };
    const res = await col.insertOne(doc);
    return serializeDoc({ _id: res.insertedId, ...doc });
  },

  async findOrCreateHydratedByUserId(userId) {
    let cart = await this.findByUserId(userId);
    if (!cart) {
      cart = await this.create(userId, null);
    }

    const itemCol = await getCollection(CART_ITEM_COLLECTION);
    const cartObjId = parseObjectIdOrNull(cart.id);
    const rawItems = serializeDocs(
      await itemCol.find({ cartId: cartObjId }).sort({ _id: 1 }).toArray()
    );

    const dishIds = rawItems.map((i) => i.dishId);
    const [dishes, restaurant] = await Promise.all([
      DishModel.findByIds(dishIds),
      cart.restaurantId ? RestaurantModel.findById(cart.restaurantId) : Promise.resolve(null),
    ]);
    const dishMap = new Map(dishes.map((d) => [d.id, d]));

    const items = rawItems
      .filter((i) => dishMap.has(i.dishId))
      .map((i) => ({
        ...i,
        dish: dishMap.get(i.dishId),
      }));

    return {
      ...cart,
      restaurant,
      items,
    };
  },

  async update(cartId, patch, incrementVersion = false) {
    const cartObjId = parseObjectIdOrNull(cartId);
    if (!cartObjId) return null;
    const col = await getCollection(CART_COLLECTION);
    const updateOp = {
      $set: { ...patch, updatedAt: new Date() },
    };
    if (incrementVersion) {
      updateOp.$inc = { version: 1 };
    }
    const res = await col.findOneAndUpdate({ _id: cartObjId }, updateOp, {
      returnDocument: 'after',
    });
    return serializeDoc(res);
  },

  async delete(cartId) {
    const cartObjId = parseObjectIdOrNull(cartId);
    if (!cartObjId) return false;
    const col = await getCollection(CART_COLLECTION);
    const res = await col.deleteOne({ _id: cartObjId });
    return res.deletedCount === 1;
  },

  async findItemById(itemId) {
    const itemObjId = parseObjectIdOrNull(itemId);
    if (!itemObjId) return null;
    const itemCol = await getCollection(CART_ITEM_COLLECTION);
    const item = serializeDoc(await itemCol.findOne({ _id: itemObjId }));
    if (!item) return null;
    const cart = await this.findById(item.cartId);
    return { ...item, cart };
  },

  async addItem({ cartId, dishId, quantity, price }) {
    const cartObjId = parseObjectIdOrNull(cartId);
    const itemCol = await getCollection(CART_ITEM_COLLECTION);
    const doc = {
      cartId: cartObjId,
      dishId,
      quantity: Number(quantity),
      price: Number(price),
    };
    const res = await itemCol.insertOne(doc);
    return serializeDoc({ _id: res.insertedId, ...doc });
  },

  async updateItem(itemId, patch) {
    const itemObjId = parseObjectIdOrNull(itemId);
    if (!itemObjId) return null;
    const itemCol = await getCollection(CART_ITEM_COLLECTION);
    const res = await itemCol.findOneAndUpdate(
      { _id: itemObjId },
      { $set: patch },
      { returnDocument: 'after' }
    );
    return serializeDoc(res);
  },

  async deleteItem(itemId) {
    const itemObjId = parseObjectIdOrNull(itemId);
    if (!itemObjId) return false;
    const itemCol = await getCollection(CART_ITEM_COLLECTION);
    const res = await itemCol.deleteOne({ _id: itemObjId });
    return res.deletedCount === 1;
  },

  async deleteItemsByCartId(cartId) {
    const cartObjId = parseObjectIdOrNull(cartId);
    if (!cartObjId) return 0;
    const itemCol = await getCollection(CART_ITEM_COLLECTION);
    const res = await itemCol.deleteMany({ cartId: cartObjId });
    return res.deletedCount;
  },

  async countItemsByCartId(cartId) {
    const cartObjId = parseObjectIdOrNull(cartId);
    if (!cartObjId) return 0;
    const itemCol = await getCollection(CART_ITEM_COLLECTION);
    return itemCol.countDocuments({ cartId: cartObjId });
  },
};
