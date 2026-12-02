import type { Role } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import * as userService from '../services/user.service';

export async function listUsers(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.validated!.query as {
      page: number;
      limit: number;
      role?: Role;
      q?: string;
      sort: 'createdAt' | '-createdAt' | 'name' | '-name';
    };
    const result = await userService.listUsers(query);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function createUser(req: Request, res: Response, next: NextFunction) {
  try {
    const body = req.validated!.body as {
      name: string;
      email: string;
      phone: string;
      password: string;
      role: Role;
    };
    const user = await userService.createUserByAdmin(body);
    res.status(201).json({ data: user });
  } catch (err) {
    next(err);
  }
}

export async function updateUserStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.validated!.params as { id: string };
    const { isActive } = req.validated!.body as { isActive: boolean };
    const user = await userService.updateUserStatus(id, isActive, req.user!.id);
    res.status(200).json({ data: user });
  } catch (err) {
    next(err);
  }
}
