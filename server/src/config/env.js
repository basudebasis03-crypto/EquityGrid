import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..', '..', '..');

dotenv.config({ path: path.join(rootDir, '.env') });

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  SERVER_PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  APP_URL: z.string().default('http://localhost:5173'),
  CORS_ORIGINS: z.string().optional().default(''),
  DATABASE_URL: z.string().optional().default(''),
  REDIS_URL: z.string().optional().default(''),
  JWT_SECRET: z
    .string()
    .min(16)
    .optional()
    .default('dev-only-jwt-secret-change-in-production-32chars'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .optional()
    .default('dev-only-refresh-secret-change-in-production-32chars'),
  COOKIE_SECRET: z
    .string()
    .min(16)
    .optional()
    .default('dev-only-cookie-secret-change-in-production-32chars'),
  CSRF_SECRET: z
    .string()
    .min(16)
    .optional()
    .default('dev-only-csrf-secret-change-in-production-32chars'),
  BCRYPT_ROUNDS: z.coerce.number().int().min(8).max(14).default(10),
  LLM_PROVIDER: z.enum(['gemini', 'openai', 'openai-compatible']).default('gemini'),
  LLM_API_KEY: z.string().optional().default(''),
  GEMINI_API_KEY: z.string().optional().default(''),
  GROQ_API_KEY: z.string().optional().default(''),
  LLM_MODEL: z.string().optional().default('gemini-2.5-flash'),
  OPENAI_BASE_URL: z.string().optional().default('https://api.openai.com/v1'),
  SEC_USER_AGENT: z
    .string()
    .default('EquityGridResearch/1.0 (contact@equitygrid.local)'),
  FRED_API_KEY: z.string().optional().default(''),
  OPENFIGI_API_KEY: z.string().optional().default(''),
  MARKET_DATA_PROVIDER: z.string().optional().default('none'),
  MARKET_DATA_API_KEY: z.string().optional().default(''),
  EMAIL_PROVIDER: z.enum(['console', 'smtp', 'resend']).default('console'),
  EMAIL_API_KEY: z.string().optional().default(''),
  EMAIL_FROM: z.string().default('no-reply@equitygrid.local'),
  GOOGLE_CLIENT_ID: z.string().optional().default(''),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(''),
  GOOGLE_CALLBACK_URL: z
    .string()
    .default('http://localhost:4000/api/v1/auth/google/callback'),
});

export function loadEnv(overrides = {}) {
  const merged = { ...process.env, ...overrides };
  const parsed = EnvSchema.safeParse(merged);

  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  const data = parsed.data;

  if (data.NODE_ENV === 'production') {
    const prodRequired = ['DATABASE_URL', 'JWT_SECRET', 'JWT_REFRESH_SECRET', 'COOKIE_SECRET'];
    for (const key of prodRequired) {
      if (!process.env[key] || process.env[key].includes('replace-with') || process.env[key].includes('dev-only')) {
        throw new Error(`Production environment requires a secure ${key}`);
      }
    }
  }

  return data;
}

export const env = loadEnv();
