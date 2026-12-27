export const CONVERSATION_COLLECTION = 'Conversation';

export const conversationJsonSchema = {
  bsonType: 'object',
  required: ['userId', 'title', 'messages', 'createdAt', 'updatedAt'],
  properties: {
    userId: { bsonType: 'objectId' },
    title: { bsonType: 'string' },
    messages: { bsonType: 'array' },
    pendingConfirmation: { bsonType: ['object', 'null'] },
    createdAt: { bsonType: 'date' },
    updatedAt: { bsonType: 'date' },
  },
};

export const conversationIndexes = [
  { key: { userId: 1 }, options: { name: 'idx_conversation_userId' } },
];
