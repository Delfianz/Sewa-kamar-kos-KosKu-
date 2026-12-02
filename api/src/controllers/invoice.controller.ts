import type { InvoiceStatus } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import * as invoiceService from '../services/invoice.service';

export async function listInvoices(req: Request, res: Response, next: NextFunction) {
  try {
    const query = req.validated!.query as {
      page: number;
      limit: number;
      status?: InvoiceStatus;
      sort: 'dueDate' | '-dueDate' | 'createdAt' | '-createdAt';
    };
    const result = await invoiceService.listInvoices(req.user!, query);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getInvoiceById(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.validated!.params as { id: string };
    const invoice = await invoiceService.getInvoiceById(id, req.user!);
    res.status(200).json({ data: invoice });
  } catch (err) {
    next(err);
  }
}
