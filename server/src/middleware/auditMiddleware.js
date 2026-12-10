import { getPrisma, isDatabaseConnected } from '../config/prisma.js';

export function auditAndTrackUsage(req, res, next) {
  const startedAt = Date.now();
  res.on('finish', () => {
    if (!isDatabaseConnected()) return;
    if (!req.originalUrl.startsWith('/api/v1')) return;

    const prisma = getPrisma();
    const durationMs = Date.now() - startedAt;

    prisma.aPIUsage
      .create({
        data: {
          userId: req.user?.id || null,
          endpoint: req.baseUrl ? `${req.baseUrl}${req.route?.path || ''}` : req.path,
          method: req.method,
          statusCode: res.statusCode,
          durationMs,
        },
      })
      .catch(() => {
        // Non-blocking telemetry
      });
  });
  next();
}
