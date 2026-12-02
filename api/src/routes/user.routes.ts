import { Role } from '@prisma/client';
import { Router } from 'express';
import * as userController from '../controllers/user.controller';
import { authenticate } from '../middlewares/auth';
import { requireRole } from '../middlewares/role';
import { validate } from '../middlewares/validate';
import { idParamSchema } from '../schemas/common.schema';
import {
  createUserBodySchema,
  listUsersQuerySchema,
  updateUserStatusBodySchema,
} from '../schemas/user.schema';

const router = Router();

router.get(
  '/',
  authenticate,
  requireRole(Role.ADMIN),
  validate({ query: listUsersQuerySchema }),
  userController.listUsers,
);
router.post(
  '/',
  authenticate,
  requireRole(Role.ADMIN),
  validate({ body: createUserBodySchema }),
  userController.createUser,
);
router.patch(
  '/:id/status',
  authenticate,
  requireRole(Role.ADMIN),
  validate({ params: idParamSchema, body: updateUserStatusBodySchema }),
  userController.updateUserStatus,
);

export default router;
