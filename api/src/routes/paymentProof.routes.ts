import { Role } from '@prisma/client';
import { Router } from 'express';
import * as paymentProofController from '../controllers/paymentProof.controller';
import { authenticate } from '../middlewares/auth';
import { requireRole } from '../middlewares/role';
import { validate } from '../middlewares/validate';
import { idParamSchema } from '../schemas/common.schema';
import { verifyPaymentProofBodySchema } from '../schemas/paymentProof.schema';

const router = Router();

router.patch(
  '/:id/verification',
  authenticate,
  requireRole(Role.OWNER),
  validate({ params: idParamSchema, body: verifyPaymentProofBodySchema }),
  paymentProofController.verifyPaymentProof,
);
router.get(
  '/:id/file',
  authenticate,
  requireRole(Role.TENANT, Role.OWNER, Role.ADMIN),
  validate({ params: idParamSchema }),
  paymentProofController.downloadPaymentProofFile,
);

export default router;
