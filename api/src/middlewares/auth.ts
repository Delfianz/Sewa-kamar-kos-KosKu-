import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import { verifyAccessToken } from '../utils/token';

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const token = req.cookies?.access_token;
  if (!token || typeof token !== 'string') {
    return next(AppError.unauthorized('Token autentikasi tidak ditemukan'));
  }

  try {
    const payload = verifyAccessToken(token);
    if (!payload.sub || !payload.role) {
      return next(AppError.unauthorized('Token tidak valid'));
    }
    req.user = {
      id: payload.sub,
      role: payload.role,
    };
    return next();
  } catch {
    return next(AppError.unauthorized('Token tidak valid atau kedaluwarsa'));
  }
}
