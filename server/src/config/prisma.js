import { PrismaClient } from '@prisma/client';
import { env } from './env.js';
import { ApiError } from '../utils/apiError.js';
import { logger } from '../utils/logger.js';

let prismaInstance = null;
let databaseConnected = false;
let testingMode = false;
let lastCheckAt = 0;
let inflightCheck = null;

export function getPrisma() {
  if (!prismaInstance) {
    prismaInstance = new PrismaClient({
      log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }
  return prismaInstance;
}

export async function checkDatabaseConnection() {
  if (testingMode) {
    return { connected: databaseConnected };
  }
  if (!env.DATABASE_URL) {
    databaseConnected = false;
    lastCheckAt = Date.now();
    return { connected: false, reason: 'DATABASE_URL not configured' };
  }
  try {
    const prisma = getPrisma();
    await prisma.$queryRaw`SELECT 1`;
    await prisma.role.count();
    databaseConnected = true;
    lastCheckAt = Date.now();
    return { connected: true };
  } catch (err) {
    databaseConnected = false;
    lastCheckAt = Date.now();
    logger.warn('PostgreSQL connection unavailable', { error: err.message });
    return { connected: false, reason: err.message };
  }
}

export async function ensureDatabaseConnection({ force = false } = {}) {
  if (testingMode) return databaseConnected;
  if (databaseConnected && !force) return true;
  if (!force && Date.now() - lastCheckAt < 4000) return false;
  if (!inflightCheck) {
    inflightCheck = checkDatabaseConnection().finally(() => {
      inflightCheck = null;
    });
  }
  const status = await inflightCheck;
  return Boolean(status?.connected);
}

export function isDatabaseConnected() {
  return databaseConnected;
}

export function isTestingMode() {
  return testingMode;
}

export async function resolveStorageBackend() {
  const connected = await ensureDatabaseConnection();
  if (connected) return 'prisma';
  if (env.NODE_ENV !== 'production' && !testingMode) return 'dev-fallback';
  return 'unavailable';
}

export async function assertPersistenceReady(
  message = 'PostgreSQL database is not connected. Configure DATABASE_URL and run Prisma migrations to enable persistent accounts.'
) {
  const mode = await resolveStorageBackend();
  if (mode === 'unavailable') {
    throw ApiError.serviceUnavailable(message);
  }
  return mode;
}

export function setPrismaForTesting(mockClient, connected = true) {
  prismaInstance = mockClient;
  databaseConnected = connected;
  testingMode = true;
}
