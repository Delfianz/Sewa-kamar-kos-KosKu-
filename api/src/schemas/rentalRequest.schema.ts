import { RequestStatus } from '@prisma/client';
import { z } from 'zod';

const startOfTodayWib = () => {
  const now = new Date();
  const wibOffsetMs = 7 * 60 * 60 * 1000;
  const wibDate = new Date(now.getTime() + wibOffsetMs);
  return new Date(Date.UTC(wibDate.getUTCFullYear(), wibDate.getUTCMonth(), wibDate.getUTCDate()));
};

export const createRentalRequestBodySchema = z
  .object({
    roomId: z.string().uuid('roomId harus berupa UUID'),
    startDate: z.coerce.date().refine((d) => !Number.isNaN(d.getTime()) && d >= startOfTodayWib(), {
      message: 'Tanggal mulai tidak boleh di masa lalu',
    }),
    months: z.coerce.number().int().min(1, 'Durasi minimal 1 bulan').max(12, 'Durasi maksimal 12 bulan'),
  })
  .strict();

export const listRentalRequestsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    status: z.nativeEnum(RequestStatus).optional(),
    sort: z.enum(['createdAt', '-createdAt']).default('-createdAt'),
  })
  .strict();

export const decideRentalRequestBodySchema = z
  .object({
    decision: z.enum(['APPROVE', 'REJECT']),
    reason: z.string().trim().max(500).optional(),
  })
  .strict()
  .refine((v) => v.decision !== 'REJECT' || (v.reason !== undefined && v.reason.length > 0), {
    message: 'Alasan penolakan wajib diisi',
    path: ['reason'],
  });
