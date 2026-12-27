import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  MONGODB_URI: z.string().optional().default(''),
  DB_NAME: z.string().min(1).default('twiggy_genie'),
  JWT_SECRET: z.string().optional().default(''),
  GEMINI_API_KEY: z.string().optional().default(''),
  GROQ_API_KEY: z.string().optional().default(''),
  OPENROUTER_API_KEY: z.string().optional().default(''),
  OPENAI_API_KEY: z.string().optional().default(''),
  AI_PROVIDER: z
    .enum(['gemini', 'groq', 'openrouter', 'openai'])
    .default('gemini'),
  AI_MODEL: z.string().optional().default('gemini-2.5-flash'),
  PORT: z.coerce.number().int().positive().optional(),
  API_PORT: z.coerce.number().int().positive().default(5000),
  MCP_PORT: z.coerce.number().int().positive().default(5001),
  FRONTEND_URL: z.string().optional().default(''),
  BACKEND_URL: z.string().optional().default(''),
  MCP_SERVER_URL: z.string().optional().default(''),
  ORDER_SIMULATOR_STEP_MS: z.coerce.number().int().positive().default(4000),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const raw = parsed.data;
const isProd = raw.NODE_ENV === 'production';

if (isProd && !raw.MONGODB_URI) {
  console.error('FATAL: MONGODB_URI must be configured in production.');
  process.exit(1);
}

if (isProd && (!raw.JWT_SECRET || raw.JWT_SECRET.length < 16 || raw.JWT_SECRET.includes('change-in-prod'))) {
  console.error('FATAL: A strong JWT_SECRET (min 16 chars) must be configured in production.');
  process.exit(1);
}

const cleanString = (v) =>
  String(v || '')
    .trim()
    .replace(/^['"]|['"]$/g, '');

const resolvedPort = raw.PORT || raw.API_PORT;

export const env = {
  ...raw,
  PORT: resolvedPort,
  API_PORT: resolvedPort,
  MONGODB_URI: cleanString(raw.MONGODB_URI) || 'mongodb://127.0.0.1:27017',
  JWT_SECRET: cleanString(raw.JWT_SECRET) || 'twiggy-genie-dev-jwt-secret-local-only',
  AI_MODEL: cleanString(raw.AI_MODEL) || 'gemini-2.5-flash',
  FRONTEND_URL: cleanString(raw.FRONTEND_URL) || (isProd ? '' : 'http://localhost:5173'),
  BACKEND_URL: cleanString(raw.BACKEND_URL) || `http://127.0.0.1:${resolvedPort}`,
  MCP_SERVER_URL: cleanString(raw.MCP_SERVER_URL) || `http://127.0.0.1:${resolvedPort}/mcp`,
};
