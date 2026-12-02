import type { NextFunction, Request, Response } from 'express';
import * as authService from '../services/auth.service';
import { clearAuthCookies, setAuthCookies } from '../utils/token';

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const body = req.validated!.body as {
      name: string;
      email: string;
      phone: string;
      password: string;
    };
    const user = await authService.registerTenant(body);
    res.status(201).json({ data: user });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const body = req.validated!.body as { email: string; password: string };
    const result = await authService.loginUser(body, { ip: req.ip, path: req.originalUrl });
    setAuthCookies(res, result.accessToken, result.refreshToken);
    res.status(200).json({ data: result.user });
  } catch (err) {
    next(err);
  }
}

export async function refresh(req: Request, res: Response, next: NextFunction) {
  try {
    const rawRefresh = req.cookies?.refresh_token as string | undefined;
    const result = await authService.refreshSession(rawRefresh);
    setAuthCookies(res, result.accessToken, result.refreshToken);
    res.status(200).json({ data: result.user });
  } catch (err) {
    next(err);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction) {
  try {
    const rawRefresh = req.cookies?.refresh_token as string | undefined;
    await authService.logoutUser(rawRefresh);
    clearAuthCookies(res);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export async function getMe(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await authService.getMe(req.user!.id);
    res.status(200).json({ data: user });
  } catch (err) {
    next(err);
  }
}

export async function updateMe(req: Request, res: Response, next: NextFunction) {
  try {
    const body = req.validated!.body as { name?: string; phone?: string };
    const user = await authService.updateMe(req.user!.id, body);
    res.status(200).json({ data: user });
  } catch (err) {
    next(err);
  }
}

export async function anonymizeMe(req: Request, res: Response, next: NextFunction) {
  try {
    await authService.anonymizeMe(req.user!.id);
    clearAuthCookies(res);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
