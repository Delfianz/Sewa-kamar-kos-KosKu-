import path from 'path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { errorHandler } from './middlewares/errorHandler';
import { getAllowedOrigins, originGuard } from './middlewares/originGuard';
import { generalLimiter } from './middlewares/rateLimit';
import apiRoutes from './routes';
import { AppError } from './utils/AppError';
import { ensureUploadDirs, getRoomsUploadDir } from './utils/fileValidation';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'none'"],
        },
      },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.use(
    cors({
      origin: getAllowedOrigins(),
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    }),
  );

  app.use(originGuard);
  app.use(cookieParser());
  app.use(express.json({ limit: '10kb' }));

  ensureUploadDirs();

  // Sajikan hanya foto kamar secara statis dengan nosniff (bukti bayar tidak pernah statis)
  app.use(
    '/uploads/rooms',
    (_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      next();
    },
    express.static(getRoomsUploadDir()),
  );

  app.get('/api/v1/openapi.yaml', (_req, res) => {
    const specPath = path.resolve(__dirname, 'docs', 'openapi.yaml');
    res.setHeader('Content-Type', 'application/yaml; charset=utf-8');
    res.sendFile(specPath);
  });

  app.use('/api/v1', generalLimiter, apiRoutes);

  app.use((_req, _res, next) => {
    next(AppError.notFound('Endpoint tidak ditemukan', 'ROUTE_NOT_FOUND'));
  });

  app.use(errorHandler);

  return app;
}
