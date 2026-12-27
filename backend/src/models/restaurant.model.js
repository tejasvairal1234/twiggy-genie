import { buildRestaurantDefaults, RESTAURANT_COLLECTION } from '../schemas/restaurant.schema.js';
import { getCollection, serializeDoc, serializeDocs } from './base.model.js';

export const RestaurantModel = {
  async create(input) {
    const col = await getCollection(RESTAURANT_COLLECTION);
    const doc = buildRestaurantDefaults(input);
    await col.insertOne(doc);
    return serializeDoc(doc);
  },

  async findById(id) {
    const col = await getCollection(RESTAURANT_COLLECTION);
    const doc = await col.findOne({ _id: id });
    return serializeDoc(doc);
  },

  async findByIds(ids) {
    if (!ids?.length) return [];
    const col = await getCollection(RESTAURANT_COLLECTION);
    const docs = await col.find({ _id: { $in: ids } }).toArray();
    return serializeDocs(docs);
  },

  async findOne(filter) {
    const col = await getCollection(RESTAURANT_COLLECTION);
    const doc = await col.findOne(filter);
    return serializeDoc(doc);
  },

  async findMany(filter = {}, options = {}) {
    const col = await getCollection(RESTAURANT_COLLECTION);
    const cursor = col.find(filter);
    if (options.sort) cursor.sort(options.sort);
    if (options.limit) cursor.limit(options.limit);
    return serializeDocs(await cursor.toArray());
  },

  async update(id, patch) {
    const col = await getCollection(RESTAURANT_COLLECTION);
    const result = await col.findOneAndUpdate(
      { _id: id },
      { $set: patch },
      { returnDocument: 'after' }
    );
    return serializeDoc(result);
  },

  async upsert(input) {
    const col = await getCollection(RESTAURANT_COLLECTION);
    const doc = buildRestaurantDefaults(input);
    const { _id, ...fields } = doc;
    await col.updateOne({ _id }, { $set: fields }, { upsert: true });
    return serializeDoc(doc);
  },

  async bulkUpsert(items) {
    if (!items?.length) return;
    const col = await getCollection(RESTAURANT_COLLECTION);
    const ops = items.map((item) => {
      const doc = buildRestaurantDefaults(item);
      const { _id, ...fields } = doc;
      return {
        updateOne: {
          filter: { _id },
          update: { $set: fields },
          upsert: true,
        },
      };
    });
    await col.bulkWrite(ops, { ordered: false });
  },

  async count() {
    const col = await getCollection(RESTAURANT_COLLECTION);
    return col.countDocuments();
  },

  async delete(id) {
    const col = await getCollection(RESTAURANT_COLLECTION);
    const res = await col.deleteOne({ _id: id });
    return res.deletedCount === 1;
  },
};
