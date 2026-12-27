import { buildUserDefaults, USER_COLLECTION } from '../schemas/user.schema.js';
import { getCollection, parseObjectIdOrNull, serializeDoc, serializeDocs } from './base.model.js';

export const UserModel = {
  async create(input) {
    const col = await getCollection(USER_COLLECTION);
    const doc = buildUserDefaults(input);
    const result = await col.insertOne(doc);
    return serializeDoc({ _id: result.insertedId, ...doc });
  },

  async findById(id) {
    const objectId = parseObjectIdOrNull(id);
    if (!objectId) return null;
    const col = await getCollection(USER_COLLECTION);
    const doc = await col.findOne({ _id: objectId });
    return serializeDoc(doc);
  },

  async findOne(filter) {
    const col = await getCollection(USER_COLLECTION);
    const doc = await col.findOne(filter);
    return serializeDoc(doc);
  },

  async findByEmail(email) {
    return this.findOne({ email: email.trim().toLowerCase() });
  },

  async findMany(filter = {}, options = {}) {
    const col = await getCollection(USER_COLLECTION);
    const cursor = col.find(filter);
    if (options.sort) cursor.sort(options.sort);
    if (options.limit) cursor.limit(options.limit);
    return serializeDocs(await cursor.toArray());
  },

  async update(id, patch) {
    const objectId = parseObjectIdOrNull(id);
    if (!objectId) return null;
    const col = await getCollection(USER_COLLECTION);
    const result = await col.findOneAndUpdate(
      { _id: objectId },
      { $set: { ...patch, updatedAt: new Date() } },
      { returnDocument: 'after' }
    );
    return serializeDoc(result);
  },

  async upsertByEmail(email, createData, updateData = {}) {
    const col = await getCollection(USER_COLLECTION);
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await col.findOne({ email: normalizedEmail });
    if (existing) {
      if (Object.keys(updateData).length > 0) {
        return this.update(existing._id.toHexString(), updateData);
      }
      return serializeDoc(existing);
    }
    return this.create({ ...createData, email: normalizedEmail });
  },

  async delete(id) {
    const objectId = parseObjectIdOrNull(id);
    if (!objectId) return false;
    const col = await getCollection(USER_COLLECTION);
    const res = await col.deleteOne({ _id: objectId });
    return res.deletedCount === 1;
  },
};
