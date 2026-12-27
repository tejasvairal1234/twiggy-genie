import test from 'node:test';
import assert from 'node:assert/strict';
import { ObjectId } from 'mongodb';
import { isValidObjectId, toObjectId } from '../src/config/db.js';
import { COLLECTION_DEFINITIONS } from '../src/schemas/index.js';
import { buildUserDefaults } from '../src/schemas/user.schema.js';
import { serializeDoc } from '../src/models/base.model.js';

test('MongoDB schemas define all 9 collections with JSON schemas and indexes', () => {
  const names = COLLECTION_DEFINITIONS.map((d) => d.name);
  assert.deepEqual(names, [
    'User',
    'Restaurant',
    'Dish',
    'Cart',
    'CartItem',
    'OrderConfirmation',
    'Order',
    'OrderItem',
    'Conversation',
  ]);
  for (const def of COLLECTION_DEFINITIONS) {
    assert.equal(def.jsonSchema.bsonType, 'object');
    assert.ok(Array.isArray(def.indexes));
  }
});

test('User schema defaults and ObjectId helpers behave cleanly', () => {
  const user = buildUserDefaults({
    name: 'Test User',
    email: 'test@example.com',
    passwordHash: 'hashed',
  });
  assert.equal(user.diet, 'veg');
  assert.equal(user.defaultBudget, 500);
  assert.deepEqual(user.allergens, []);

  const oid = new ObjectId();
  assert.equal(isValidObjectId(oid.toHexString()), true);
  assert.equal(isValidObjectId('not-an-id'), false);
  assert.equal(toObjectId(oid.toHexString()).toHexString(), oid.toHexString());
  assert.throws(() => toObjectId('bad'), /Invalid ObjectId/);

  const serialized = serializeDoc({ _id: oid, userId: oid, name: 'Test' });
  assert.equal(serialized.id, oid.toHexString());
  assert.equal(serialized.userId, oid.toHexString());
  assert.equal(serialized._id, undefined);
});
