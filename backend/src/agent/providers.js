import { GoogleGenAI } from '@google/genai';
import OpenAI from 'openai';
import { env } from '../config/env.js';

const DEFAULT_MODELS = {
  gemini: 'gemini-2.5-flash',
  groq: 'llama-3.3-70b-versatile',
  openrouter: 'openai/gpt-4o-mini',
  openai: 'gpt-4o-mini',
};

// Approximate USD cost per 1M tokens [input, output] for eval reporting
const COST_PER_MILLION = {
  gemini: { input: 0.15, output: 0.6 },
  groq: { input: 0.59, output: 0.79 },
  openrouter: { input: 0.15, output: 0.6 },
  openai: { input: 0.15, output: 0.6 },
};

export function resolveProviderConfig(overrides = {}) {
  const provider = (overrides.provider || env.AI_PROVIDER || 'gemini').toLowerCase();
  const model = overrides.model || env.AI_MODEL || DEFAULT_MODELS[provider] || DEFAULT_MODELS.gemini;

  const keyMap = {
    gemini: env.GEMINI_API_KEY,
    groq: env.GROQ_API_KEY,
    openrouter: env.OPENROUTER_API_KEY,
    openai: env.OPENAI_API_KEY,
  };

  const apiKey = overrides.apiKey || keyMap[provider] || '';
  return { provider, model, apiKey };
}

export function estimateCostUsd(provider, inputTokens = 0, outputTokens = 0) {
  const rates = COST_PER_MILLION[provider] || COST_PER_MILLION.gemini;
  const cost =
    (Number(inputTokens) / 1_000_000) * rates.input +
    (Number(outputTokens) / 1_000_000) * rates.output;
  return Math.round(cost * 1_000_000) / 1_000_000;
}

const GEMINI_ALLOWED_SCHEMA_KEYS = new Set([
  'anyOf',
  'default',
  'description',
  'enum',
  'example',
  'format',
  'items',
  'maxItems',
  'maxLength',
  'maxProperties',
  'maximum',
  'minItems',
  'minLength',
  'minProperties',
  'minimum',
  'nullable',
  'pattern',
  'properties',
  'propertyOrdering',
  'required',
  'title',
  'type',
]);

export function sanitizeJsonSchemaForGemini(schema) {
  if (!schema || typeof schema !== 'object') return { type: 'object', properties: {} };

  const out = {};
  for (const [key, val] of Object.entries(schema)) {
    if (key === 'exclusiveMinimum' && typeof val === 'number') {
      if (out.minimum === undefined) out.minimum = val;
      continue;
    }
    if (key === 'exclusiveMaximum' && typeof val === 'number') {
      if (out.maximum === undefined) out.maximum = val;
      continue;
    }
    if (!GEMINI_ALLOWED_SCHEMA_KEYS.has(key)) continue;
    out[key] = val;
  }

  if (Array.isArray(out.type)) {
    const nonNull = out.type.find((t) => t !== 'null');
    out.type = nonNull || 'string';
    out.nullable = true;
  }

  if (out.properties && typeof out.properties === 'object') {
    const nextProps = {};
    for (const [k, v] of Object.entries(out.properties)) {
      nextProps[k] = sanitizeJsonSchemaForGemini(v);
    }
    out.properties = nextProps;
  }

  if (out.items) {
    out.items = sanitizeJsonSchemaForGemini(out.items);
  }

  if (Array.isArray(out.anyOf)) {
    out.anyOf = out.anyOf.map(sanitizeJsonSchemaForGemini);
  }

  return out;
}

export function createProviderAdapter(overrides = {}) {
  const { provider, model, apiKey } = resolveProviderConfig(overrides);

  if (!apiKey) {
    const err = new Error(
      `Missing API key for AI provider "${provider}". Set ${provider.toUpperCase()}_API_KEY in your .env file.`
    );
    err.code = 'MISSING_AI_API_KEY';
    err.statusCode = 503;
    throw err;
  }

  if (provider === 'gemini') {
    const ai = new GoogleGenAI({ apiKey });

    return {
      provider,
      model,
      async runTurn({ systemPrompt, messages, tools, executeTool }) {
        const functionDeclarations = tools.map((t) => {
          const sanitized = sanitizeJsonSchemaForGemini(t.inputSchema);
          const hasProps =
            sanitized?.properties && Object.keys(sanitized.properties).length > 0;
          return {
            name: t.name,
            description: t.description,
            ...(hasProps ? { parameters: sanitized } : {}),
          };
        });

        const contents = messages.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        }));

        let totalInputTokens = 0;
        let totalOutputTokens = 0;
        let finalText = '';

        for (let step = 0; step < 8; step++) {
          const response = await ai.models.generateContent({
            model,
            contents,
            config: {
              systemInstruction: systemPrompt,
              temperature: 0.2,
              tools: [{ functionDeclarations }],
            },
          });

          if (response.usageMetadata) {
            totalInputTokens += response.usageMetadata.promptTokenCount || 0;
            totalOutputTokens += response.usageMetadata.candidatesTokenCount || 0;
          }

          const candidate = response.candidates?.[0];
          const parts = candidate?.content?.parts || [];
          const functionCalls = parts.filter((p) => p.functionCall).map((p) => p.functionCall);
          const textParts = parts.filter((p) => typeof p.text === 'string').map((p) => p.text);

          if (functionCalls.length === 0) {
            finalText = textParts.join('\n').trim() || response.text || '';
            break;
          }

          contents.push({
            role: 'model',
            parts,
          });

          const responseParts = [];
          for (const fc of functionCalls) {
            const toolResult = await executeTool(fc.name, fc.args || {});
            const responsePayload =
              toolResult && typeof toolResult === 'object' && !Array.isArray(toolResult)
                ? toolResult
                : { result: toolResult };
            responseParts.push({
              functionResponse: {
                name: fc.name,
                response: responsePayload,
              },
            });
          }

          contents.push({
            role: 'user',
            parts: responseParts,
          });
        }

        return {
          text: finalText,
          usage: {
            inputTokens: totalInputTokens,
            outputTokens: totalOutputTokens,
            estimatedCostUsd: estimateCostUsd(provider, totalInputTokens, totalOutputTokens),
          },
        };
      },
    };
  }

  // OpenAI-compatible providers: openai, groq, openrouter
  const baseURLMap = {
    groq: 'https://api.groq.com/openai/v1',
    openrouter: 'https://openrouter.ai/api/v1',
    openai: undefined,
  };

  const client = new OpenAI({
    apiKey,
    ...(baseURLMap[provider] ? { baseURL: baseURLMap[provider] } : {}),
  });

  return {
    provider,
    model,
    async runTurn({ systemPrompt, messages, tools, executeTool }) {
      const openAiTools = tools.map((t) => ({
        type: 'function',
        function: {
          name: t.name,
          description: t.description,
          parameters: t.inputSchema || { type: 'object', properties: {} },
        },
      }));

      const chatMessages = [
        { role: 'system', content: systemPrompt },
        ...messages.map((m) => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: m.content,
        })),
      ];

      let totalInputTokens = 0;
      let totalOutputTokens = 0;
      let finalText = '';

      for (let step = 0; step < 8; step++) {
        const completion = await client.chat.completions.create({
          model,
          messages: chatMessages,
          tools: openAiTools,
          tool_choice: 'auto',
          temperature: 0.2,
        });

        if (completion.usage) {
          totalInputTokens += completion.usage.prompt_tokens || 0;
          totalOutputTokens += completion.usage.completion_tokens || 0;
        }

        const msg = completion.choices?.[0]?.message;
        if (!msg) break;

        if (!msg.tool_calls || msg.tool_calls.length === 0) {
          finalText = (msg.content || '').trim();
          break;
        }

        chatMessages.push(msg);

        for (const tc of msg.tool_calls) {
          let parsedArgs = {};
          try {
            parsedArgs = tc.function.arguments ? JSON.parse(tc.function.arguments) : {};
          } catch {
            parsedArgs = {};
          }
          const toolResult = await executeTool(tc.function.name, parsedArgs);
          chatMessages.push({
            role: 'tool',
            tool_call_id: tc.id,
            content: JSON.stringify(toolResult),
          });
        }
      }

      return {
        text: finalText,
        usage: {
          inputTokens: totalInputTokens,
          outputTokens: totalOutputTokens,
          estimatedCostUsd: estimateCostUsd(provider, totalInputTokens, totalOutputTokens),
        },
      };
    },
  };
}
