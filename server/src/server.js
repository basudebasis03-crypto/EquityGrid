import { env } from './config/env.js';
import { checkDatabaseConnection } from './config/prisma.js';
import { initCache } from './cache/cacheManager.js';
import { registerJobHandler } from './jobs/queueManager.js';
import { createApp } from './app.js';
import { logger } from './utils/logger.js';

function withTimeout(promise, ms, fallback) {
  return Promise.race([
    promise,
    new Promise((resolve) => setTimeout(() => resolve(fallback), ms)),
  ]);
}

async function bootstrap() {
  const app = createApp();
  const port = Number(process.env.SERVER_PORT || process.env.PORT || env.SERVER_PORT || 4000);

  app.listen(port, '0.0.0.0', () => {
    logger.info(`EquityGrid API server listening on http://localhost:${port}`, {
      env: env.NODE_ENV,
    });
  });

  // Connect PostgreSQL & Redis asynchronously with bounded timeouts so HTTP server is never blocked
  const [dbStatus, cacheStatus] = await Promise.all([
    withTimeout(checkDatabaseConnection(), 5000, { connected: false, reason: 'Initial check timed out' }),
    withTimeout(initCache(), 3000, { mode: 'memory', connected: false }),
  ]);

  registerJobHandler('market-refresh', async (payload) => {
    logger.info('Executed background market-refresh job', { ticker: payload?.ticker });
  });

  logger.info('EquityGrid dependencies initialized', {
    database: dbStatus.connected ? 'connected' : 'disconnected',
    cache: cacheStatus.mode,
  });
}

bootstrap().catch((err) => {
  logger.error('Failed to start EquityGrid server', { error: err.message });
  process.exit(1);
});
