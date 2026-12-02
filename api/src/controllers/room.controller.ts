import type { RoomStatus } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import * as roomService from '../services/room.service';

export async function listFacilities(_req: Request, res: Response, next: NextFunction) {
  try {
    const facilities = await roomService.listFacilities();
    res.status(200).json({ data: facilities });
  } catch (err) {
    next(err);
  }
}

export async function listRooms(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.validated!.query as {
      page: number;
      limit: number;
      q?: string;
      city?: string;
      type?: string;
      minPrice?: number;
      maxPrice?: number;
      available?: boolean;
      sort: 'monthlyPrice' | '-monthlyPrice' | 'createdAt' | '-createdAt';
    };
    const result = await roomService.listRooms(query);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getRoomById(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.validated!.params as { id: string };
    const room = await roomService.getRoomById(id);
    res.status(200).json({ data: room });
  } catch (err) {
    next(err);
  }
}

export async function createRoom(req: Request, res: Response, next: NextFunction) {
  try {
    const body = req.validated!.body as {
      propertyId: string;
      roomNumber: string;
      type: string;
      monthlyPrice: number;
      facilityIds: string[];
    };
    const room = await roomService.createRoom(req.user!.id, body);
    res.status(201).json({ data: room });
  } catch (err) {
    next(err);
  }
}

export async function updateRoom(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.validated!.params as { id: string };
    const body = req.validated!.body as {
      roomNumber?: string;
      type?: string;
      monthlyPrice?: number;
      status?: RoomStatus;
      facilityIds?: string[];
    };
    const room = await roomService.updateRoom(id, req.user!.id, body);
    res.status(200).json({ data: room });
  } catch (err) {
    next(err);
  }
}

export async function deleteRoom(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.validated!.params as { id: string };
    await roomService.deleteRoom(id, req.user!.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export async function uploadRoomPhoto(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.validated!.params as { id: string };
    const result = await roomService.uploadRoomPhoto(id, req.user!.id, req.file);
    res.status(201).json({ data: result });
  } catch (err) {
    next(err);
  }
}
