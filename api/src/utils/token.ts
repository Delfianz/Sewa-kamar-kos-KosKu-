import jwt from 'jsonwebtoken';
import type { CookieOptions, Response } from 'express';
import type { Role } from '@prisma/client';

export interface AccessTokenPayload {
  sub: string;
  role: Role;
  iat?: number;
  exp?: number;
}

export function getJwtSecret(): string {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (secret && secret.length >= 32) {
    return secret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_ACCESS_SECRET harus minimal 32 karakter di produksi');
  }
  return 'kosku-dev-secret-minimum-32-bytes-long-key';
}

export function signAccessToken(userId: string, role: Role): string {
  return jwt.sign({ sub: userId, role }, getJwtSecret(), {
    algorithm: 'HS256',
    expiresIn: '15m',
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, getJwtSecret(), {
    algorithms: ['HS256'],
  }) as AccessTokenPayload;
}

function isCookieSecure(): boolean {
  if (process.env.COOKIE_SECURE === 'true') return true;
  if (process.env.COOKIE_SECURE === 'false') return false;
  return process.env.NODE_ENV === 'production';
}

export function setAuthCookies(res: Response, accessToken: string, refreshToken: string): void {
  const secure = isCookieSecure();

  const accessOpts: CookieOptions = {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: 15 * 60 * 1000,
  };

  const refreshOpts: CookieOptions = {
    httpOnly: true,
    secure,
    sameSite: 'strict',
    path: '/api/v1/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };

  res.cookie('access_token', accessToken, accessOpts);
  res.cookie('refresh_token', refreshToken, refreshOpts);
}

export function clearAuthCookies(res: Response): void {
  const secure = isCookieSecure();
  res.clearCookie('access_token', {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
  });
  res.clearCookie('refresh_token', {
    httpOnly: true,
    secure,
    sameSite: 'strict',
    path: '/api/v1/auth',
  });
}
