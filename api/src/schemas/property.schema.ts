import { z } from 'zod';

export const listPropertiesQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    city: z.string().trim().max(80).optional(),
  })
  .strict();

export const createPropertyBodySchema = z
  .object({
    name: z.string().trim().min(3, 'Nama properti minimal 3 karakter').max(120),
    address: z.string().trim().min(5, 'Alamat minimal 5 karakter').max(500),
    city: z.string().trim().min(2, 'Kota minimal 2 karakter').max(80),
    rules: z.string().trim().max(2000).optional().nullable(),
  })
  .strict();

export const updatePropertyBodySchema = z
  .object({
    name: z.string().trim().min(3).max(120).optional(),
    address: z.string().trim().min(5).max(500).optional(),
    city: z.string().trim().min(2).max(80).optional(),
    rules: z.string().trim().max(2000).optional().nullable(),
    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, {
    message: 'Minimal satu kolom harus diubah',
  });
