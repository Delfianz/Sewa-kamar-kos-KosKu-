import { Role } from '@prisma/client';
import { Router } from 'express';
import * as invoiceController from '../controllers/invoice.controller';
import * as paymentProofController from '../controllers/paymentProof.controller';
import { authenticate } from '../middlewares/auth';
import { uploadLimiter } from '../middlewares/rateLimit';
import { requireRole } from '../middlewares/role';
import { uploadPaymentProofMiddleware } from '../middlewares/upload';
import { validate } from '../middlewares/validate';
import { idParamSchema } from '../schemas/common.schema';
import { listInvoicesQuerySchema } from '../schemas/invoice.schema';

const router = Router();

router.get(
  '/',
  authenticate,
  requireRole(Role.TENANT, Role.OWNER, Role.ADMIN),
  validate({ query: listInvoicesQuerySchema }),
  invoiceController.listInvoices,
);
router.get(
  '/:id',
  authenticate,
  requireRole(Role.TENANT, Role.OWNER, Role.ADMIN),
  validate({ params: idParamSchema }),
  invoiceController.getInvoiceById,
);
router.post(
  '/:id/payment-proofs',
  authenticate,
  requireRole(Role.TENANT),
  uploadLimiter,
  validate({ params: idParamSchema }),
  uploadPaymentProofMiddleware,
  paymentProofController.uploadPaymentProof,
);

export default router;
