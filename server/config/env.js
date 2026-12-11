import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load root .env first, then server/.env if present (local dev convenience; Vercel injects process.env)
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

function parseAllowedOrigins(rawOrigin) {
  if (!rawOrigin) {
    return ['http://localhost:5173'];
  }
  return rawOrigin
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

export function getEnv() {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const isTest = nodeEnv === 'test';

  return {
    NODE_ENV: nodeEnv,
    IS_PROD: nodeEnv === 'production',
    IS_TEST: isTest,
    IS_VERCEL: process.env.VERCEL === '1',
    PORT: Number(process.env.PORT) || 5000,
    MONGODB_URI: process.env.MONGODB_URI || '',
    JWT_SECRET: process.env.JWT_SECRET || (isTest ? 'test-only-jwt-secret-not-for-production' : ''),
    ALLOWED_ORIGINS: parseAllowedOrigins(process.env.CLIENT_ORIGIN),
    ADMIN_NAME: process.env.ADMIN_NAME || '',
    ADMIN_EMAIL: process.env.ADMIN_EMAIL || '',
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || '',
  };
}

export function validateEnv({ requireSeed = false } = {}) {
  const env = getEnv();
  if (env.IS_TEST) return env;

  const missing = [];
  if (!env.MONGODB_URI) missing.push('MONGODB_URI');
  if (!env.JWT_SECRET) missing.push('JWT_SECRET');

  if (requireSeed) {
    if (!env.ADMIN_NAME) missing.push('ADMIN_NAME');
    if (!env.ADMIN_EMAIL) missing.push('ADMIN_EMAIL');
    if (!env.ADMIN_PASSWORD) missing.push('ADMIN_PASSWORD');
  }

  if (missing.length > 0) {
    throw new Error(`Missing required environment variable(s): ${missing.join(', ')}`);
  }

  return env;
}
