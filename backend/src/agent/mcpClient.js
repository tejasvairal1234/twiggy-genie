import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { env } from '../config/env.js';

export async function createMcpToolSession(bearerToken, mcpUrl = env.MCP_SERVER_URL) {
  const transport = new StreamableHTTPClientTransport(new URL(mcpUrl), {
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
    {
      capabilities: {},
    }
  );

  await client.connect(transport);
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
      await client.close();
    },
  };
}
