import { z } from 'zod';

export const registerBodySchema = z
  .object({
    name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(100, 'Nama maksimal 100 karakter'),
    email: z.string().trim().email('Format email tidak valid').max(255).transform((v) => v.toLowerCase()),
    phone: z
      .string()
      .trim()
      .min(8, 'Nomor telepon minimal 8 digit')
      .max(20, 'Nomor telepon maksimal 20 karakter')
      .regex(/^[0-9+\-\s]+$/, 'Nomor telepon hanya boleh berisi angka, +, -, atau spasi'),
    password: z
      .string()
      .min(8, 'Kata sandi minimal 8 karakter')
      .max(72, 'Kata sandi maksimal 72 karakter'),
    consent: z.literal(true, {
      errorMap: () => ({ message: 'Persetujuan penggunaan data pribadi wajib dicentang' }),
    }),
  })
  .strict();

export const loginBodySchema = z
  .object({
    email: z.string().trim().email('Format email tidak valid').max(255).transform((v) => v.toLowerCase()),
    password: z.string().min(1, 'Kata sandi wajib diisi').max(72),
  })
  .strict();

export const updateProfileBodySchema = z
  .object({
    name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(100).optional(),
    phone: z
      .string()
      .trim()
      .min(8, 'Nomor telepon minimal 8 digit')
      .max(20)
      .regex(/^[0-9+\-\s]+$/, 'Nomor telepon tidak valid')
      .optional(),
  })
  .strict()
  .refine((v) => v.name !== undefined || v.phone !== undefined, {
    message: 'Minimal satu kolom harus diubah',
  });
