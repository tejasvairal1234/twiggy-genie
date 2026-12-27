import { CONVERSATION_COLLECTION } from '../schemas/conversation.schema.js';
import { getCollection, parseObjectIdOrNull, serializeDoc, serializeDocs } from './base.model.js';

export const ConversationModel = {
  async create({ userId, title, messages = [], pendingConfirmation = null }) {
    const col = await getCollection(CONVERSATION_COLLECTION);
    const now = new Date();
    const doc = {
      userId: parseObjectIdOrNull(userId),
      title: title || 'New Genie Chat',
      messages,
      pendingConfirmation,
      createdAt: now,
      updatedAt: now,
    };
    const res = await col.insertOne(doc);
    return serializeDoc({ _id: res.insertedId, ...doc });
  },

  async findById(id) {
    const objId = parseObjectIdOrNull(id);
    if (!objId) return null;
    const col = await getCollection(CONVERSATION_COLLECTION);
    return serializeDoc(await col.findOne({ _id: objId }));
  },

  async findOne(filter) {
    const col = await getCollection(CONVERSATION_COLLECTION);
    return serializeDoc(await col.findOne(filter));
  },

  async findByIdAndUser(id, userId) {
    const objId = parseObjectIdOrNull(id);
    const userObjId = parseObjectIdOrNull(userId);
    if (!objId || !userObjId) return null;
    const col = await getCollection(CONVERSATION_COLLECTION);
    return serializeDoc(await col.findOne({ _id: objId, userId: userObjId }));
  },

  async findManyByUser(userId, limit = 25) {
    const userObjId = parseObjectIdOrNull(userId);
    if (!userObjId) return [];
    const col = await getCollection(CONVERSATION_COLLECTION);
    const docs = await col
      .find(
        { userId: userObjId },
        { projection: { _id: 1, title: 1, updatedAt: 1, createdAt: 1 } }
      )
      .sort({ updatedAt: -1 })
      .limit(limit)
      .toArray();
    return serializeDocs(docs);
  },

  async update(id, patch) {
    const objId = parseObjectIdOrNull(id);
    if (!objId) return null;
    const col = await getCollection(CONVERSATION_COLLECTION);
    const res = await col.findOneAndUpdate(
      { _id: objId },
      { $set: { ...patch, updatedAt: new Date() } },
      { returnDocument: 'after' }
    );
    return serializeDoc(res);
  },

  async delete(id) {
    const objId = parseObjectIdOrNull(id);
    if (!objId) return false;
    const col = await getCollection(CONVERSATION_COLLECTION);
    const res = await col.deleteOne({ _id: objId });
    return res.deletedCount === 1;
  },
};
