import { InvoiceStatus } from '@prisma/client';
import { z } from 'zod';

export const listInvoicesQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    status: z.nativeEnum(InvoiceStatus).optional(),
    sort: z.enum(['dueDate', '-dueDate', 'createdAt', '-createdAt']).default('-createdAt'),
  })
  .strict();
