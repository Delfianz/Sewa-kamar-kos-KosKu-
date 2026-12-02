import { Role } from '@prisma/client';
import { Router } from 'express';
import * as dashboardController from '../controllers/dashboard.controller';
import { authenticate } from '../middlewares/auth';
import { requireRole } from '../middlewares/role';

const router = Router();

router.get(
  '/',
  authenticate,
  requireRole(Role.ADMIN, Role.OWNER, Role.TENANT),
  dashboardController.getDashboard,
);

export default router;
