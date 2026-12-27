import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { env } from '../config/env.js';
import { createUserMcpServer } from '../mcp/server.js';
import { resolveUserFromToken } from '../middleware/auth.js';
import { UserModel } from '../models/user.model.js';

async function connectHttpMcp(url, bearerToken) {
  const transport = new StreamableHTTPClientTransport(new URL(url), {
    requestInit: {
      headers: {
        Authorization: `Bearer ${bearerToken}`,
      },
    },
  });

  const client = new Client(
    {
      name: 'twiggy-genie-agent',
      version: '1.0.0',
    },
    { capabilities: {} }
  );

  try {
    await client.connect(transport);
    return { client, transport };
  } catch (err) {
    await client.close().catch(() => {});
    throw err;
  }
}

async function connectInMemoryMcp(bearerToken) {
  const user = await resolveUserFromToken(bearerToken);
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const mcpServer = createUserMcpServer(async () => {
    const freshUser = await UserModel.findById(user.id);
    return freshUser || user;
  });

  const client = new Client(
    {
      name: 'twiggy-genie-agent',
      version: '1.0.0',
    },
    { capabilities: {} }
  );

  await Promise.all([mcpServer.connect(serverTransport), client.connect(clientTransport)]);

  return {
    client,
    transport: clientTransport,
    extraClose: () => mcpServer.close().catch(() => {}),
  };
}

export async function createMcpToolSession(bearerToken, mcpUrl = env.MCP_SERVER_URL) {
  const localUnifiedUrl = `http://127.0.0.1:${env.PORT}/mcp`;
  const candidateUrls = [...new Set([mcpUrl, localUnifiedUrl].filter(Boolean))];

  let connection = null;
  let lastError = null;

  for (const url of candidateUrls) {
    try {
      connection = await connectHttpMcp(url, bearerToken);
      break;
    } catch (err) {
      lastError = err;
      // Do not fall back on authentication errors
      if (/\b(401|403|Unauthorized|Forbidden)\b/i.test(err?.message || '')) {
        throw err;
      }
    }
  }

  if (!connection) {
    console.warn(
      `[MCP Client] Remote HTTP /mcp unavailable (${lastError?.message || 'connection failed'}). Falling back to in-process MCP transport.`
    );
    connection = await connectInMemoryMcp(bearerToken);
  }

  const { client, transport, extraClose } = connection;
  const { tools } = await client.listTools();

  return {
    tools,
    async callTool(name, args = {}) {
      const startedAt = Date.now();
      const result = await client.callTool({
        name,
        arguments: args,
      });
      const durationMs = Date.now() - startedAt;

      let parsedData = result.structuredContent ?? null;
      if (!parsedData && Array.isArray(result.content)) {
        const textBlock = result.content.find((c) => c.type === 'text');
        if (textBlock?.text) {
          try {
            parsedData = JSON.parse(textBlock.text);
          } catch {
            parsedData = { text: textBlock.text };
          }
        }
      }

      return {
        isError: Boolean(result.isError),
        data: parsedData,
        rawText: result.content?.map((c) => c.text).filter(Boolean).join('\n') || '',
        durationMs,
      };
    },
    async close() {
      try {
        await transport.terminateSession?.();
      } catch {
        // Ignore session termination failures on close
      }
      await client.close().catch(() => {});
      if (extraClose) await extraClose();
    },
  };
}
