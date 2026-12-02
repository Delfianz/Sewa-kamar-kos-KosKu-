import { Role } from '@prisma/client';
import { AppError } from '../utils/AppError';
import { comparePassword, generateRandomToken, hashPassword, hashToken } from '../utils/hash';
import { logSecurityEvent } from '../utils/logger';
import { prisma } from '../utils/prisma';
import { signAccessToken } from '../utils/token';

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function sanitizeUser<T extends { passwordHash?: string }>(user: T): Omit<T, 'passwordHash'> {
  const { passwordHash: _removed, ...rest } = user;
  return rest;
}

export async function registerTenant(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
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
      role: Role.TENANT,
      isActive: true,
    },
  });

  return sanitizeUser(user);
}

export async function loginUser(
  input: { email: string; password: string },
  meta?: { ip?: string; path?: string },
) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) {
    logSecurityEvent({
      event: 'LOGIN_FAILED',
      statusCode: 401,
      ip: meta?.ip,
      path: meta?.path,
      detail: 'USER_NOT_FOUND',
    });
    throw AppError.unauthorized('Email atau kata sandi salah', 'INVALID_CREDENTIALS');
  }

  const valid = await comparePassword(input.password, user.passwordHash);
  if (!valid) {
    logSecurityEvent({
      event: 'LOGIN_FAILED',
      userId: user.id,
      role: user.role,
      statusCode: 401,
      ip: meta?.ip,
      path: meta?.path,
      detail: 'INVALID_PASSWORD',
    });
    throw AppError.unauthorized('Email atau kata sandi salah', 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    logSecurityEvent({
      event: 'LOGIN_INACTIVE_ACCOUNT',
      userId: user.id,
      role: user.role,
      statusCode: 403,
      ip: meta?.ip,
      path: meta?.path,
    });
    throw AppError.forbidden('Akun Anda dinonaktifkan. Hubungi admin.', 'ACCOUNT_INACTIVE');
  }

  const rawRefresh = generateRandomToken();
  const refreshHash = hashToken(rawRefresh);
  const expiresAt = new Date(Date.now() + REFRESH_TTL_MS);

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: refreshHash,
      expiresAt,
    },
  });

  const accessToken = signAccessToken(user.id, user.role);

  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken: rawRefresh,
  };
}

export async function refreshSession(rawRefreshToken: string | undefined) {
  if (!rawRefreshToken) {
    throw AppError.unauthorized('Refresh token tidak ditemukan', 'UNAUTHORIZED');
  }

  const tokenHash = hashToken(rawRefreshToken);
  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!stored) {
    throw AppError.unauthorized('Refresh token tidak valid', 'INVALID_REFRESH_TOKEN');
  }

  if (stored.revokedAt !== null) {
    // Deteksi pemakaian ulang refresh token: cabut semua token aktif milik pengguna
    await prisma.refreshToken.updateMany({
      where: { userId: stored.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    logSecurityEvent({
      event: 'REFRESH_TOKEN_REUSE_DETECTED',
      userId: stored.userId,
      role: stored.user.role,
      statusCode: 401,
    });
    throw AppError.unauthorized('Sesi telah dicabut karena terdeteksi pemakaian ulang token', 'TOKEN_REUSED');
  }

  if (stored.expiresAt < new Date()) {
    throw AppError.unauthorized('Refresh token telah kedaluwarsa', 'TOKEN_EXPIRED');
  }

  if (!stored.user.isActive) {
    throw AppError.forbidden('Akun Anda dinonaktifkan', 'ACCOUNT_INACTIVE');
  }

  const newRawRefresh = generateRandomToken();
  const newRefreshHash = hashToken(newRawRefresh);
  const newExpiresAt = new Date(Date.now() + REFRESH_TTL_MS);

  await prisma.$transaction([
    prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    }),
    prisma.refreshToken.create({
      data: {
        userId: stored.userId,
        tokenHash: newRefreshHash,
        expiresAt: newExpiresAt,
      },
    }),
  ]);

  const accessToken = signAccessToken(stored.user.id, stored.user.role);

  return {
    user: sanitizeUser(stored.user),
    accessToken,
    refreshToken: newRawRefresh,
  };
}

export async function logoutUser(rawRefreshToken: string | undefined): Promise<void> {
  if (!rawRefreshToken) return;
  const tokenHash = hashToken(rawRefreshToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw AppError.notFound('Pengguna tidak ditemukan');
  }
  return sanitizeUser(user);
}

export async function updateMe(userId: string, data: { name?: string; phone?: string }) {
  const user = await prisma.user.update({
    where: { id: userId },
    data,
  });
  return sanitizeUser(user);
}

export async function anonymizeMe(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw AppError.notFound('Pengguna tidak ditemukan');
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: {
        name: 'Pengguna Dihapus',
        email: `deleted_${userId}@anonymized.local`,
        phone: '0000000000',
        isActive: false,
      },
    }),
    prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);
}
