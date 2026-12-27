import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApiApp } from '../src/app.js';
import { createMcpExpressApp } from '../src/mcp/server.js';
import { ORDER_TRANSITIONS } from '../src/services/simulator.service.js';
import { signAuthToken } from '../src/middleware/auth.js';

function listen(app) {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test('REST API health, 401 protection on private endpoints, unified /mcp mount, and validation', async () => {
  const { server, baseUrl } = await listen(createApiApp());
  try {
    const health = await fetch(`${baseUrl}/health`);
    assert.equal(health.status, 200);
    const healthJson = await health.json();
    assert.equal(healthJson.status, 'ok');
    assert.equal(healthJson.mcpEndpoint, '/mcp');

    // Unified /mcp route on API server must also enforce Bearer auth
    const mcpUnauth = await fetch(`${baseUrl}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', method: 'initialize', id: 1 }),
    });
    assert.equal(mcpUnauth.status, 401);

    // Private endpoints must reject missing bearer tokens with 401
    for (const path of ['/api/auth/me', '/api/cart', '/api/orders']) {
      const res = await fetch(`${baseUrl}${path}`);
      assert.equal(res.status, 401, `${path} should require authentication`);
    }

    // Signup validation rejects invalid email/short password before DB
    const badSignup = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'not-an-email', password: '123' }),
    });
    assert.equal(badSignup.status, 400);
    const badJson = await badSignup.json();
    assert.equal(badJson.error.code, 'VALIDATION_ERROR');

    // JWT signing produces verifiable token structure
    const token = signAuthToken({ id: '65f000000000000000000001', email: 'test@example.com' });
    assert.equal(token.split('.').length, 3);
  } finally {
    server.close();
  }
});

test('MCP /mcp endpoint enforces Bearer authentication', async () => {
  const { server, baseUrl } = await listen(createMcpExpressApp());
  try {
    const health = await fetch(`${baseUrl}/health`);
    assert.equal(health.status, 200);

    const unauth = await fetch(`${baseUrl}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', method: 'initialize', id: 1 }),
    });
    assert.equal(unauth.status, 401);

    const badToken = await fetch(`${baseUrl}/mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer invalid.jwt.token',
      },
      body: JSON.stringify({ jsonrpc: '2.0', method: 'initialize', id: 1 }),
    });
    assert.equal(badToken.status, 401);
  } finally {
    server.close();
  }
});

test('Order lifecycle simulator allows only valid forward state transitions', () => {
  assert.deepEqual(ORDER_TRANSITIONS, {
    PLACED: 'ACCEPTED',
    ACCEPTED: 'PREPARING',
    PREPARING: 'OUT_FOR_DELIVERY',
    OUT_FOR_DELIVERY: 'DELIVERED',
  });
  assert.equal(ORDER_TRANSITIONS.DELIVERED, undefined);
  assert.equal(ORDER_TRANSITIONS.CANCELLED, undefined);
});

test('Error handler maps MongoDB selection timeout to 503 DATABASE_UNAVAILABLE and duplicate key to 409', async () => {
  const { errorHandler } = await import('../src/middleware/errorHandler.js');
  let statusCode = 0;
  let body = null;
  const mockRes = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      body = payload;
      return this;
    },
  };
  errorHandler(
    { name: 'MongoServerSelectionError', message: 'Server selection timeout' },
    {},
    mockRes,
    () => {}
  );
  assert.equal(statusCode, 503);
  assert.equal(body.error.code, 'DATABASE_UNAVAILABLE');

  errorHandler({ code: 11000, message: 'E11000 duplicate key error' }, {}, mockRes, () => {});
  assert.equal(statusCode, 409);
  assert.equal(body.error.code, 'DUPLICATE_KEY');
});

test('Chat validation accepts null, empty, or omitted conversationId', async () => {
  const { chatSchema } = await import('../src/routes/chat.routes.js');
  const parsedNull = chatSchema.safeParse({ message: 'hi', conversationId: null });
  assert.equal(parsedNull.success, true);
  assert.equal(parsedNull.data.conversationId, undefined);

  const parsedEmpty = chatSchema.safeParse({ message: 'hi', conversationId: '' });
  assert.equal(parsedEmpty.success, true);
  assert.equal(parsedEmpty.data.conversationId, undefined);

  const parsedValid = chatSchema.safeParse({ message: 'hi', conversationId: 'conv_123' });
  assert.equal(parsedValid.success, true);
  assert.equal(parsedValid.data.conversationId, 'conv_123');
});

test('Dish search endpoint validates query parameters before database access', async () => {
  const { server, baseUrl } = await listen(createApiApp());
  try {
    const res = await fetch(`${baseUrl}/api/restaurants/search/dishes?maxPrice=-5`);
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.error.code, 'VALIDATION_ERROR');

    const badPage = await fetch(`${baseUrl}/api/restaurants/search/dishes?page=0`);
    assert.equal(badPage.status, 400);
  } finally {
    server.close();
  }
});
