import { ObjectId } from 'mongodb';
import { getDB, isValidObjectId, toObjectId } from '../config/db.js';

export function serializeDoc(doc) {
  if (!doc) return null;
  const out = {};
  for (const [key, val] of Object.entries(doc)) {
    if (key === '_id') {
      out.id = val instanceof ObjectId ? val.toHexString() : String(val);
    } else if (val instanceof ObjectId) {
      out[key] = val.toHexString();
    } else {
      out[key] = val;
    }
  }
  return out;
}

export function serializeDocs(docs) {
  return (docs || []).map(serializeDoc);
}

export async function getCollection(name) {
  const db = await getDB();
  return db.collection(name);
}

export function parseObjectIdOrNull(id) {
  if (!isValidObjectId(id)) return null;
  return toObjectId(id);
}
