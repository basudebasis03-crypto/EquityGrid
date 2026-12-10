import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} does not exist.`,
    },
  });
}

export function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || (err.type === 'entity.too.large' ? 413 : 500);
  const code = err.code || (statusCode === 413 ? 'PAYLOAD_TOO_LARGE' : 'INTERNAL_ERROR');

  if (statusCode >= 500) {
    logger.error('Unhandled API error', {
      path: req.originalUrl,
      method: req.method,
      statusCode,
      error: err.message,
    });
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message:
        statusCode >= 500 && env.NODE_ENV === 'production'
          ? 'An unexpected server error occurred.'
          : err.message || 'Request failed',
      ...(err.details ? { details: err.details } : {}),
    },
  });
}
