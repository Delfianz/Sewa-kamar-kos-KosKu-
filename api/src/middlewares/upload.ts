import multer from 'multer';

const TWO_MB = 2 * 1024 * 1024;
const FIVE_MB = 5 * 1024 * 1024;

export const uploadRoomPhotoMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: TWO_MB,
    files: 1,
  },
}).single('file');

export const uploadPaymentProofMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: FIVE_MB,
    files: 1,
  },
}).single('file');
