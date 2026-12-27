import { MongoClient, ObjectId } from 'mongodb';
import { applySchemasAndIndexes } from '../schemas/index.js';
import { AppError } from '../utils/errors.js';
import { env } from './env.js';

const globalForMongo = globalThis;

function getState() {
  if (!globalForMongo.__twiggyMongo) {
    globalForMongo.__twiggyMongo = {
      client: null,
      db: null,
      connectPromise: null,
      schemasApplied: false,
    };
  }
  return globalForMongo.__twiggyMongo;
}

export function redactMongoUri(uri) {
  try {
    const parsed = new URL(uri);
    if (parsed.username || parsed.password) {
      parsed.username = '***';
      parsed.password = '***';
    }
    return parsed.toString();
  } catch {
    return '[invalid-mongodb-uri]';
  }
}

export function isValidObjectId(value) {
  return (
    value instanceof ObjectId ||
    (typeof value === 'string' &&
      ObjectId.isValid(value) &&
      String(new ObjectId(value)) === value)
  );
}

export function toObjectId(value) {
  if (value instanceof ObjectId) return value;
  if (isValidObjectId(value)) return new ObjectId(value);
  throw new AppError(400, 'INVALID_ID', `Invalid ObjectId: ${value}`);
}

export async function connectDB({ applySchemas = true } = {}) {
  const state = getState();
  if (state.db) {
    if (applySchemas && !state.schemasApplied) {
      await applySchemasAndIndexes(state.db);
      state.schemasApplied = true;
    }
    return state.db;
  }

  if (!state.connectPromise) {
    state.connectPromise = (async () => {
      const client = new MongoClient(env.MONGODB_URI || 'mongodb://127.0.0.1:27017', {
        maxPoolSize: 20,
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000,
      });

      try {
        await client.connect();
        await client.db(env.DB_NAME).command({ ping: 1 });

        state.client = client;
        state.db = client.db(env.DB_NAME);

        if (applySchemas) {
          await applySchemasAndIndexes(state.db);
          state.schemasApplied = true;
        }

        console.log(`Connected to MongoDB (${env.DB_NAME}) via native driver.`);
        return state.db;
      } catch (err) {
        await client.close().catch(() => {});
        state.client = null;
        state.db = null;
        state.connectPromise = null;

        console.error(
          `[MongoDB Connection Error] Could not connect to ${redactMongoUri(env.MONGODB_URI || 'mongodb://127.0.0.1:27017')} (db: ${env.DB_NAME}): ${err.message}`
        );
        throw new AppError(
          503,
          'DATABASE_UNAVAILABLE',
          'Database connection failed. Please check MONGODB_URI and DB_NAME configuration.'
        );
      }
    })();
  }

  return state.connectPromise;
}

export async function getDB() {
  const state = getState();
  if (state.db) return state.db;
  return connectDB({ applySchemas: true });
}

export async function pingDB() {
  const state = getState();
  if (!state.db) return false;
  try {
    await state.db.command({ ping: 1 });
    return true;
  } catch {
    return false;
  }
}

export async function closeDB() {
  const state = getState();
  if (state.client) {
    await state.client.close();
  }
  state.client = null;
  state.db = null;
  state.connectPromise = null;
  state.schemasApplied = false;
}
