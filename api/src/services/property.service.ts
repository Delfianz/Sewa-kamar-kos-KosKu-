import { Prisma, Role } from '@prisma/client';
import { AppError } from '../utils/AppError';
import { buildPaginationMeta } from '../utils/pagination';
import { prisma } from '../utils/prisma';

export async function listProperties(
  actor: { id: string; role: Role },
  query: { page: number; limit: number; city?: string },
) {
  const where: Prisma.PropertyWhereInput = {};
  if (actor.role === Role.OWNER) {
    where.ownerId = actor.id;
  }
  if (query.city) {
    where.city = { contains: query.city, mode: 'insensitive' };
  }

  const [total, properties] = await Promise.all([
    prisma.property.count({ where }),
    prisma.property.findMany({
      where,
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      orderBy: { createdAt: 'desc' },
      include: {
        owner: { select: { id: true, name: true } },
        _count: { select: { rooms: true } },
      },
    }),
  ]);

  return {
    data: properties,
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

export async function createProperty(
  ownerId: string,
  input: { name: string; address: string; city: string; rules?: string | null },
) {
  return prisma.property.create({
    data: {
      ownerId,
      name: input.name,
      address: input.address,
      city: input.city,
      rules: input.rules ?? null,
      isActive: true,
    },
  });
}

export async function updateProperty(
  propertyId: string,
  ownerId: string,
  input: { name?: string; address?: string; city?: string; rules?: string | null; isActive?: boolean },
) {
  const property = await prisma.property.findUnique({ where: { id: propertyId } });
  if (!property) {
    throw AppError.notFound('Properti tidak ditemukan');
  }
  if (property.ownerId !== ownerId) {
    throw AppError.forbidden('Anda tidak berhak mengubah properti milik pemilik lain');
  }

  return prisma.property.update({
    where: { id: propertyId },
    data: input,
  });
}
