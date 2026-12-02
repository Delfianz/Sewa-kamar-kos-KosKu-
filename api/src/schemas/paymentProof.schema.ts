import { z } from 'zod';

export const verifyPaymentProofBodySchema = z
  .object({
    decision: z.enum(['APPROVE', 'REJECT']),
    reason: z.string().trim().max(500).optional(),
  })
  .strict()
  .refine((v) => v.decision !== 'REJECT' || (v.reason !== undefined && v.reason.length > 0), {
    message: 'Alasan penolakan wajib diisi',
    path: ['reason'],
  });
