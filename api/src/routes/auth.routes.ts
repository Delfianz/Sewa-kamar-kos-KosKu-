import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { authenticate } from '../middlewares/auth';
import { authLimiter, registerLimiter } from '../middlewares/rateLimit';
import { validate } from '../middlewares/validate';
import {
  loginBodySchema,
  registerBodySchema,
  updateProfileBodySchema,
} from '../schemas/auth.schema';

const router = Router();

router.post('/register', registerLimiter, validate({ body: registerBodySchema }), authController.register);
router.post('/login', authLimiter, validate({ body: loginBodySchema }), authController.login);
router.post('/refresh', authLimiter, authController.refresh);
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.getMe);
router.patch('/me', authenticate, validate({ body: updateProfileBodySchema }), authController.updateMe);
router.delete('/me', authenticate, authController.anonymizeMe);

export default router;
