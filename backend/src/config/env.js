// config/env.js
// Loads secret settings from the ROOT .env file and checks they are valid.
// We use Zod (a free validation library) so the server refuses to start
// if a required setting is missing or wrong.

const path = require('path');
// Load .env from the PROJECT ROOT (two folders up from src/config/).
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const { z } = require('zod');

const envSchema = z.object({
  PORT: z.string().default('4000'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(10, 'JWT_SECRET must be at least 10 characters'),
  SESSION_SECRET: z.string().min(10, 'SESSION_SECRET must be at least 10 characters'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  RATE_LIMIT_MAX: z.string().default('100'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const env = parsed.data;

module.exports = {
  port: env.PORT,
  nodeEnv: env.NODE_ENV,
  databaseUrl: env.DATABASE_URL,
  jwtSecret: env.JWT_SECRET,
  sessionSecret: env.SESSION_SECRET,
  clientUrl: env.CLIENT_URL,
  rateLimitMax: parseInt(env.RATE_LIMIT_MAX, 10),
  isProduction: env.NODE_ENV === 'production',
};
