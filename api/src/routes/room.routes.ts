import { Role } from '@prisma/client';
import { Router } from 'express';
import * as roomController from '../controllers/room.controller';
import { authenticate } from '../middlewares/auth';
import { uploadLimiter } from '../middlewares/rateLimit';
import { requireRole } from '../middlewares/role';
import { uploadRoomPhotoMiddleware } from '../middlewares/upload';
import { validate } from '../middlewares/validate';
import { idParamSchema } from '../schemas/common.schema';
import {
  createRoomBodySchema,
  listRoomsQuerySchema,
  updateRoomBodySchema,
} from '../schemas/room.schema';

const router = Router();

router.get('/', validate({ query: listRoomsQuerySchema }), roomController.listRooms);
router.get('/:id', validate({ params: idParamSchema }), roomController.getRoomById);
router.post(
  '/',
  authenticate,
  requireRole(Role.OWNER),
  validate({ body: createRoomBodySchema }),
  roomController.createRoom,
);
router.patch(
  '/:id',
  authenticate,
  requireRole(Role.OWNER),
  validate({ params: idParamSchema, body: updateRoomBodySchema }),
  roomController.updateRoom,
);
router.delete(
  '/:id',
  authenticate,
  requireRole(Role.OWNER),
  validate({ params: idParamSchema }),
  roomController.deleteRoom,
);
router.post(
  '/:id/photos',
  authenticate,
  requireRole(Role.OWNER),
  uploadLimiter,
  validate({ params: idParamSchema }),
  uploadRoomPhotoMiddleware,
  roomController.uploadRoomPhoto,
);

export default router;
