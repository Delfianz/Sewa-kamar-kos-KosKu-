import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';

const UNSAFE_METHODS = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

export function getAllowedOrigins(): string[] {
  const raw = process.env.CORS_ORIGINS || 'http://localhost:3000';
  return raw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}

export function originGuard(req: Request, _res: Response, next: NextFunction): void {
  if (!UNSAFE_METHODS.has(req.method)) {
    return next();
  }

  const origin = req.headers.origin;
  if (!origin) {
    return next();
  }

  const allowed = getAllowedOrigins();
  if (!allowed.includes(origin)) {
    return next(AppError.forbidden('Origin permintaan tidak diizinkan', 'ORIGIN_FORBIDDEN'));
  }

  return next();
}
