import { Role } from '@prisma/client';
import { Router } from 'express';
import * as propertyController from '../controllers/property.controller';
import { authenticate } from '../middlewares/auth';
import { requireRole } from '../middlewares/role';
import { validate } from '../middlewares/validate';
import { idParamSchema } from '../schemas/common.schema';
import {
  createPropertyBodySchema,
  listPropertiesQuerySchema,
  updatePropertyBodySchema,
} from '../schemas/property.schema';

const router = Router();

router.get(
  '/',
  authenticate,
  requireRole(Role.OWNER, Role.ADMIN),
  validate({ query: listPropertiesQuerySchema }),
  propertyController.listProperties,
);
router.post(
  '/',
  authenticate,
  requireRole(Role.OWNER),
  validate({ body: createPropertyBodySchema }),
  propertyController.createProperty,
);
router.patch(
  '/:id',
  authenticate,
  requireRole(Role.OWNER),
  validate({ params: idParamSchema, body: updatePropertyBodySchema }),
  propertyController.updateProperty,
);

export default router;
