import { Role } from '@prisma/client';
import { Router } from 'express';
import * as rentalRequestController from '../controllers/rentalRequest.controller';
import { authenticate } from '../middlewares/auth';
import { requireRole } from '../middlewares/role';
import { validate } from '../middlewares/validate';
import { idParamSchema } from '../schemas/common.schema';
import {
  createRentalRequestBodySchema,
  decideRentalRequestBodySchema,
  listRentalRequestsQuerySchema,
} from '../schemas/rentalRequest.schema';

const router = Router();

router.post(
  '/',
  authenticate,
  requireRole(Role.TENANT),
  validate({ body: createRentalRequestBodySchema }),
  rentalRequestController.createRentalRequest,
);
router.get(
  '/',
  authenticate,
  requireRole(Role.TENANT, Role.OWNER, Role.ADMIN),
  validate({ query: listRentalRequestsQuerySchema }),
  rentalRequestController.listRentalRequests,
);
router.patch(
  '/:id/cancel',
  authenticate,
  requireRole(Role.TENANT),
  validate({ params: idParamSchema }),
  rentalRequestController.cancelRentalRequest,
);
router.patch(
  '/:id/decision',
  authenticate,
  requireRole(Role.OWNER),
  validate({ params: idParamSchema, body: decideRentalRequestBodySchema }),
  rentalRequestController.decideRentalRequest,
);

export default router;
