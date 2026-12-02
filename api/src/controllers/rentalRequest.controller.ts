import type { RequestStatus } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import * as rentalRequestService from '../services/rentalRequest.service';

export async function createRentalRequest(req: Request, res: Response, next: NextFunction) {
  try {
    const body = req.validated!.body as { roomId: string; startDate: Date; months: number };
    const created = await rentalRequestService.createRentalRequest(req.user!.id, body);
    res.status(201).json({ data: created });
  } catch (err) {
    next(err);
  }
}

export async function listRentalRequests(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.validated!.query as {
      page: number;
      limit: number;
      status?: RequestStatus;
      sort: 'createdAt' | '-createdAt';
    };
    const result = await rentalRequestService.listRentalRequests(req.user!, query);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function cancelRentalRequest(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.validated!.params as { id: string };
    const updated = await rentalRequestService.cancelRentalRequest(id, req.user!.id);
    res.status(200).json({ data: updated });
  } catch (err) {
    next(err);
  }
}

export async function decideRentalRequest(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.validated!.params as { id: string };
    const body = req.validated!.body as { decision: 'APPROVE' | 'REJECT'; reason?: string };
    const result = await rentalRequestService.decideRentalRequest(id, req.user!.id, body);
    res.status(200).json({ data: result });
  } catch (err) {
    next(err);
  }
}
