import { resolveStorageBackend } from '../config/prisma.js';
import { getCacheStatus } from '../cache/cacheManager.js';
import { getQueueStatus } from '../jobs/queueManager.js';
import { researchService } from '../services/researchService.js';

export const healthController = {
  async getHealth(_req, res) {
    const storageMode = await resolveStorageBackend();
    res.json({
      success: true,
      ok: true,
      service: 'equitygrid-api',
      timestamp: new Date().toISOString(),
      database: storageMode === 'prisma' ? 'connected' : storageMode,
      cache: getCacheStatus(),
      queues: getQueueStatus(),
      ai: researchService.getAiHealth(),
    });
  },
};
