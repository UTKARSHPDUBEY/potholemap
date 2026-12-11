import mongoose from 'mongoose';
import { DB_CONNECT_TIMEOUT_MS, DB_SOCKET_TIMEOUT_MS } from './constants.js';
import { getEnv } from './env.js';

// Cache connection across Vercel serverless invocations to prevent cold-start connection storms
if (!globalThis._mongooseCache) {
  globalThis._mongooseCache = { conn: null, promise: null };
}

export async function connectDb() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const cache = globalThis._mongooseCache;
  if (cache.conn && mongoose.connection.readyState === 1) {
    return cache.conn;
  }

  const env = getEnv();
  if (!env.MONGODB_URI) {
    throw new Error('MONGODB_URI environment variable is not configured');
  }

  if (!cache.promise) {
    cache.promise = mongoose
      .connect(env.MONGODB_URI, {
        serverSelectionTimeoutMS: DB_CONNECT_TIMEOUT_MS,
        socketTimeoutMS: DB_SOCKET_TIMEOUT_MS,
        maxPoolSize: 5,
      })
      .then((mongooseInstance) => mongooseInstance.connection)
      .catch((err) => {
        cache.promise = null;
        throw err;
      });
  }

  cache.conn = await cache.promise;
  return cache.conn;
}
