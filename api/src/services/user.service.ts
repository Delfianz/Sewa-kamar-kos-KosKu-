import { Prisma, Role } from '@prisma/client';
import { AppError } from '../utils/AppError';
import { hashPassword } from '../utils/hash';
import { buildPaginationMeta } from '../utils/pagination';
import { prisma } from '../utils/prisma';
import { sanitizeUser } from './auth.service';

export async function listUsers(query: {
  page: number;
  limit: number;
  role?: Role;
  q?: string;
  sort: 'createdAt' | '-createdAt' | 'name' | '-name';
}) {
  const where: Prisma.UserWhereInput = {};
  if (query.role) {
    where.role = query.role;
  }
  if (query.q) {
    where.OR = [
      { name: { contains: query.q, mode: 'insensitive' } },
      { email: { contains: query.q, mode: 'insensitive' } },
    ];
  }

  const orderDir = query.sort.startsWith('-') ? 'desc' : 'asc';
  const orderField = query.sort.replace(/^-/, '') as 'createdAt' | 'name';

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      orderBy: { [orderField]: orderDir },
    }),
  ]);

  return {
    data: users.map(sanitizeUser),
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

export async function createUserByAdmin(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: Role;
}) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw AppError.conflict('Email sudah terdaftar', 'EMAIL_EXISTS');
  }

  const passwordHash = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      phone: input.phone,
      passwordHash,
      role: input.role,
      isActive: true,
    },
  });

  return sanitizeUser(user);
}

export async function updateUserStatus(targetId: string, isActive: boolean, actorId: string) {
  if (targetId === actorId && !isActive) {
    throw AppError.conflict('Admin tidak dapat menonaktifkan akunnya sendiri', 'SELF_DEACTIVATE_FORBIDDEN');
  }

  const target = await prisma.user.findUnique({ where: { id: targetId } });
  if (!target) {
    throw AppError.notFound('Pengguna tidak ditemukan');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: targetId },
      data: { isActive },
    });
    if (!isActive) {
      await tx.refreshToken.updateMany({
        where: { userId: targetId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    return user;
  });

  return sanitizeUser(updated);
}
