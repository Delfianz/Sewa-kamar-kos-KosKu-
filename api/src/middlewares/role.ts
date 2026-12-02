import type { Role } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import { logSecurityEvent } from '../utils/logger';

export function requireRole(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(AppError.unauthorized('Autentikasi diperlukan'));
    }

    if (allowedRoles.length === 0 || !allowedRoles.includes(req.user.role)) {
      logSecurityEvent({
        event: 'ACCESS_DENIED_ROLE',
        userId: req.user.id,
        role: req.user.role,
        statusCode: 403,
        path: req.originalUrl,
        ip: req.ip,
      });
      return next(AppError.forbidden('Peran Anda tidak diizinkan mengakses endpoint ini'));
    }

    return next();
  };
}
