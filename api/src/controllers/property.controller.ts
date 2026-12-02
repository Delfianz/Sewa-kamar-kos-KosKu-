import type { NextFunction, Request, Response } from 'express';
import * as propertyService from '../services/property.service';

export async function listProperties(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.validated!.query as { page: number; limit: number; city?: string };
    const result = await propertyService.listProperties(req.user!, query);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function createProperty(req: Request, res: Response, next: NextFunction) {
  try {
    const body = req.validated!.body as {
      name: string;
      address: string;
      city: string;
      rules?: string | null;
    };
    const property = await propertyService.createProperty(req.user!.id, body);
    res.status(201).json({ data: property });
  } catch (err) {
    next(err);
  }
}

export async function updateProperty(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.validated!.params as { id: string };
    const body = req.validated!.body as {
      name?: string;
      address?: string;
      city?: string;
      rules?: string | null;
      isActive?: boolean;
    };
    const property = await propertyService.updateProperty(id, req.user!.id, body);
    res.status(200).json({ data: property });
  } catch (err) {
    next(err);
  }
}
