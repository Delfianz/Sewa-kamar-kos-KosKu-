import { Prisma } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { MulterError } from 'multer';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';
import { logErrorEvent, logSecurityEvent } from '../utils/logger';

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    if (err.statusCode === 403) {
      logSecurityEvent({
        event: 'FORBIDDEN_ACCESS',
        userId: req.user?.id,
        role: req.user?.role,
        statusCode: 403,
        path: req.originalUrl,
        ip: req.ip,
        detail: err.code,
      });
    }
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Input tidak valid',
        details,
      },
    });
    return;
  }

  if (err instanceof MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Ukuran berkas melebihi batas maksimal yang diizinkan'
        : 'Gagal memproses berkas unggahan';
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message,
        details: [{ path: 'file', message }],
      },
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      res.status(409).json({
        error: {
          code: 'CONFLICT',
          message: 'Data duplikat sudah ada',
          details: [],
        },
      });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Data tidak ditemukan',
          details: [],
        },
      });
      return;
    }
    if (err.code === 'P2003') {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Referensi data tidak valid',
          details: [],
        },
      });
      return;
    }
  }

  // Tangani JSON body malformed atau payload terlalu besar dari express.json()
  if (err && typeof err === 'object' && 'type' in err) {
    const bodyErr = err as { type?: string; status?: number };
    if (bodyErr.type === 'entity.too.large') {
      res.status(413).json({
        error: {
          code: 'PAYLOAD_TOO_LARGE',
          message: 'Ukuran permintaan melebihi batas maksimal',
          details: [],
        },
      });
      return;
    }
    if (bodyErr.type === 'entity.parse.failed') {
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Format JSON tidak valid',
          details: [],
        },
      });
      return;
    }
  }

  logErrorEvent('UNHANDLED_ERROR', err instanceof Error ? err.message : 'Unknown error');
  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Terjadi kesalahan pada server',
      details: [],
    },
  });
}
