import type { NextFunction, Request, Response } from 'express';
import * as dashboardService from '../services/dashboard.service';

export async function getDashboard(req: Request, res: Response, next: NextFunction) {
  try {
    const summary = await dashboardService.getDashboardSummary(req.user!);
    res.status(200).json({ data: summary });
  } catch (err) {
    next(err);
  }
}
