import type { NextFunction, Request, Response } from 'express';
import * as paymentProofService from '../services/paymentProof.service';

export async function uploadPaymentProof(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.validated!.params as { id: string };
    const proof = await paymentProofService.uploadPaymentProof(id, req.user!.id, req.file);
    res.status(201).json({ data: proof });
  } catch (err) {
    next(err);
  }
}

export async function verifyPaymentProof(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.validated!.params as { id: string };
    const body = req.validated!.body as { decision: 'APPROVE' | 'REJECT'; reason?: string };
    const result = await paymentProofService.verifyPaymentProof(id, req.user!.id, body);
    res.status(200).json({ data: result });
  } catch (err) {
    next(err);
  }
}

export async function downloadPaymentProofFile(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.validated!.params as { id: string };
    const info = await paymentProofService.getPaymentProofFileInfo(id, req.user!);
    res.setHeader('Content-Type', info.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${info.fileName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(info.absolutePath);
  } catch (err) {
    next(err);
  }
}
