import Redis from 'ioredis';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

const MAX_MEMORY_ITEMS = 500;
const memoryStore = new Map();

let redisClient = null;
let redisReady = false;

export async function initCache() {
  if (!env.REDIS_URL || env.NODE_ENV === 'test') {
    redisReady = false;
    return { mode: 'memory', connected: false };
  }

  try {
    redisClient = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      lazyConnect: true,
      connectTimeout: 2500,
    });
    redisClient.on('error', (err) => {
      redisReady = false;
      logger.warn('Redis error; using in-memory TTL fallback', { error: err.message });
    });
    await redisClient.connect();
    await redisClient.ping();
    redisReady = true;
    logger.info('Redis cache connected');
    return { mode: 'redis', connected: true };
  } catch (err) {
    redisReady = false;
    if (redisClient) {
      redisClient.disconnect();
      redisClient = null;
    }
    logger.warn('Redis unavailable; using bounded in-memory cache', { error: err.message });
    return { mode: 'memory', connected: false, reason: err.message };
  }
}

export function getCacheStatus() {
  return {
    mode: redisReady ? 'redis' : 'memory',
    connected: redisReady,
  };
}

export function getRedisConnection() {
  return redisReady ? redisClient : null;
}

export async function cacheGet(key) {
  if (redisReady && redisClient) {
    try {
      const val = await redisClient.get(key);
      return val ? JSON.parse(val) : null;
    } catch {
      // fall through to memory cache
    }
  }
  const entry = memoryStore.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    memoryStore.delete(key);
    return null;
  }
  return entry.value;
}

export async function cacheSet(key, value, ttlSeconds = 300) {
  if (redisReady && redisClient) {
    try {
      await redisClient.set(key, JSON.stringify(value), 'EX', ttlSeconds);
      return;
    } catch {
      // fall through
    }
  }
  if (memoryStore.size >= MAX_MEMORY_ITEMS) {
    const oldestKey = memoryStore.keys().next().value;
    if (oldestKey) memoryStore.delete(oldestKey);
  }
  memoryStore.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

export async function cacheDel(key) {
  memoryStore.delete(key);
  if (redisReady && redisClient) {
    try {
      await redisClient.del(key);
    } catch {
      // ignore
    }
  }
}
