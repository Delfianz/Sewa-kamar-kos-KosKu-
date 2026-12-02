import { RoomStatus } from '@prisma/client';
import { z } from 'zod';

export const listRoomsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    q: z.string().trim().max(100).optional(),
    city: z.string().trim().max(80).optional(),
    type: z.string().trim().max(40).optional(),
    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().nonnegative().optional(),
    available: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
    sort: z.enum(['monthlyPrice', '-monthlyPrice', 'createdAt', '-createdAt']).default('-createdAt'),
  })
  .strict()
  .refine((v) => v.minPrice === undefined || v.maxPrice === undefined || v.minPrice <= v.maxPrice, {
    message: 'minPrice tidak boleh lebih besar dari maxPrice',
    path: ['minPrice'],
  });

export const createRoomBodySchema = z
  .object({
    propertyId: z.string().uuid('propertyId harus berupa UUID'),
    roomNumber: z.string().trim().min(1, 'Nomor kamar wajib diisi').max(20),
    type: z.string().trim().min(2, 'Tipe kamar minimal 2 karakter').max(40),
    monthlyPrice: z.coerce.number().positive('Harga bulanan harus lebih dari 0'),
    facilityIds: z.array(z.string().uuid('facilityId harus berupa UUID')).default([]),
  })
  .strict();

export const updateRoomBodySchema = z
  .object({
    roomNumber: z.string().trim().min(1).max(20).optional(),
    type: z.string().trim().min(2).max(40).optional(),
    monthlyPrice: z.coerce.number().positive('Harga bulanan harus lebih dari 0').optional(),
    status: z.nativeEnum(RoomStatus).optional(),
    facilityIds: z.array(z.string().uuid('facilityId harus berupa UUID')).optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, {
    message: 'Minimal satu kolom harus diubah',
  });
