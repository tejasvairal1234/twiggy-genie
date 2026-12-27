import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import { createUserMcpServer } from '../src/mcp/server.js';
import { sanitizeJsonSchemaForGemini } from '../src/agent/providers.js';
import { toJsonSchemaCompat } from '@modelcontextprotocol/sdk/server/zod-json-schema-compat.js';
import { normalizeObjectSchema } from '@modelcontextprotocol/sdk/server/zod-compat.js';

test('MCP server registers all 8 required commerce tools', () => {
  const server = createUserMcpServer(async () => ({
    id: 'user-1',
    city: 'Bengaluru',
    diet: 'veg',
    allergens: [],
  }));

  const registeredNames = Object.keys(server._registeredTools);
  const expectedTools = [
    'search_restaurants',
    'get_menu',
    'add_to_cart',
    'view_cart',
    'preview_order',
    'place_order',
    'track_order',
    'cancel_order',
  ];

  for (const name of expectedTools) {
    assert.ok(registeredNames.includes(name), `Missing MCP tool: ${name}`);
  }
  assert.equal(registeredNames.length, 8);
});

test('Gemini schema sanitizer strips exclusiveMinimum and unsupported JSON Schema keys from all MCP tools', () => {
  const server = createUserMcpServer(async () => ({
    id: 'user-1',
    city: 'Bengaluru',
    diet: 'veg',
    allergens: [],
  }));

  for (const [name, tool] of Object.entries(server._registeredTools)) {
    const obj = normalizeObjectSchema(tool.inputSchema);
    const jsonSchema = obj
      ? toJsonSchemaCompat(obj, { strictUnions: true, pipeStrategy: 'input' })
      : { type: 'object', properties: {} };

    const sanitized = sanitizeJsonSchemaForGemini(jsonSchema);
    const serialized = JSON.stringify(sanitized);
    assert.equal(serialized.includes('exclusiveMinimum'), false, `${name} leaked exclusiveMinimum`);
    assert.equal(serialized.includes('exclusiveMaximum'), false, `${name} leaked exclusiveMaximum`);
    assert.equal(serialized.includes('additionalProperties'), false, `${name} leaked additionalProperties`);
    assert.equal(serialized.includes('$schema'), false, `${name} leaked $schema`);
  }
});

test('createMcpToolSession does not swallow 401 auth errors when /mcp returns 401', async () => {
  const app = express();
  app.post('/mcp', (_req, res) => res.status(401).json({ error: 'Unauthorized' }));
  const srv = http.createServer(app);
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const { port } = srv.address();

  try {
    const { createMcpToolSession } = await import('../src/agent/mcpClient.js');
    await assert.rejects(
      () => createMcpToolSession('invalid-token', `http://127.0.0.1:${port}/mcp`),
      /401|Unauthorized/
    );
  } finally {
    srv.close();
  }
});
