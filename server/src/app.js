import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import { openApiSpec } from './config/openapi.js';
import apiV1 from './routes/index.js';
import { healthController } from './controllers/healthController.js';
import { researchController } from './controllers/researchController.js';
import { authenticateOptional } from './middleware/authMiddleware.js';
import { csrfProtection } from './middleware/csrfMiddleware.js';
import { generalApiLimiter, aiResearchRateLimiter } from './middleware/rateLimitMiddleware.js';
import { validateBody } from './middleware/validateMiddleware.js';
import { researchQuerySchema } from './validators/researchValidators.js';
import { auditAndTrackUsage } from './middleware/auditMiddleware.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDistDir = path.resolve(__dirname, '..', '..', 'client', 'dist');

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: env.NODE_ENV === 'production' ? undefined : false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const configuredOrigins = [
    env.CLIENT_URL,
    env.APP_URL,
    env.CORS_ORIGINS,
    'https://equity-grid.vercel.app',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:4000',
    'http://127.0.0.1:4173',
  ]
    .filter(Boolean)
    .flatMap((entry) => String(entry).split(','))
    .map((u) => u.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const allowedOrigins = new Set(configuredOrigins);
  const vercelPreviewPattern = /^https:\/\/equity-grid(?:-[a-z0-9-]+)*\.vercel\.app$/i;
  const anyVercelPattern = /^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.vercel\.app$/i;

  const corsOptions = {
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.trim().replace(/\/+$/, '');
      if (
        allowedOrigins.has(cleanOrigin) ||
        vercelPreviewPattern.test(cleanOrigin) ||
        anyVercelPattern.test(cleanOrigin)
      ) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS policy`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'X-Refresh-Token'],
    optionsSuccessStatus: 204,
  };

  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));

  app.use(cookieParser(env.COOKIE_SECRET));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));

  app.use('/api', generalApiLimiter);
  app.use('/api', auditAndTrackUsage);
  app.use('/api', csrfProtection);

  // OpenAPI & Swagger docs
  app.get('/api/v1/openapi.json', (_req, res) => res.json(openApiSpec));
  app.use('/api/v1/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  // Primary v1 REST API + direct /api compatibility aliases (/api/auth, /api/chat, /api/news, /api/market, /api/research)
  app.use('/api/v1', apiV1);
  app.use('/api', apiV1);

  // Backwards-compatible aliases for existing endpoints
  app.get('/api/health', healthController.getHealth);
  app.post(
    '/api/research',
    aiResearchRateLimiter,
    authenticateOptional,
    validateBody(researchQuerySchema),
    researchController.runLegacy
  );

  // Serve built React frontend in production if present
  if (env.NODE_ENV === 'production' && fs.existsSync(clientDistDir)) {
    app.use(express.static(clientDistDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      return res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  }

  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}
