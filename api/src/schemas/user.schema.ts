import { Role } from '@prisma/client';
import { z } from 'zod';

export const listUsersQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    role: z.nativeEnum(Role).optional(),
    q: z.string().trim().max(100).optional(),
    sort: z.enum(['createdAt', '-createdAt', 'name', '-name']).default('-createdAt'),
  })
  .strict();

export const createUserBodySchema = z
  .object({
    name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(100),
    email: z.string().trim().email('Format email tidak valid').max(255).transform((v) => v.toLowerCase()),
    phone: z
      .string()
      .trim()
      .min(8, 'Nomor telepon minimal 8 digit')
      .max(20)
      .regex(/^[0-9+\-\s]+$/, 'Nomor telepon tidak valid'),
    password: z.string().min(8, 'Kata sandi minimal 8 karakter').max(72),
    role: z.enum([Role.OWNER, Role.ADMIN, Role.TENANT]).default(Role.OWNER),
  })
  .strict();

export const updateUserStatusBodySchema = z
  .object({
    isActive: z.boolean({ required_error: 'isActive wajib berupa boolean' }),
  })
  .strict();
