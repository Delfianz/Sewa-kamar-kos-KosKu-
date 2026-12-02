import { Router } from 'express';
import * as roomController from '../controllers/room.controller';
import authRoutes from './auth.routes';
import dashboardRoutes from './dashboard.routes';
import invoiceRoutes from './invoice.routes';
import paymentProofRoutes from './paymentProof.routes';
import propertyRoutes from './property.routes';
import rentalRequestRoutes from './rentalRequest.routes';
import roomRoutes from './room.routes';
import userRoutes from './user.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({ data: { status: 'ok', service: 'kosku-api' } });
});

router.get('/facilities', roomController.listFacilities);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/properties', propertyRoutes);
router.use('/rooms', roomRoutes);
router.use('/rental-requests', rentalRequestRoutes);
router.use('/invoices', invoiceRoutes);
router.use('/payment-proofs', paymentProofRoutes);
router.use('/dashboard', dashboardRoutes);

export default router;
