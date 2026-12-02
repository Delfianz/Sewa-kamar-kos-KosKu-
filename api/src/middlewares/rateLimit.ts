import rateLimit from 'express-rate-limit';
import type { Request } from 'express';

const isRateLimitSkipped = () => process.env.DISABLE_RATE_LIMIT === 'true';

const rateLimitHandler = (_req: Request, res: any) => {
  res.status(429).json({
    error: {
      code: 'RATE_LIMITED',
      message: 'Terlalu banyak permintaan, silakan coba lagi nanti',
      details: [],
    },
  });
};

export const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  skip: isRateLimitSkipped,
  handler: rateLimitHandler,
});

export const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  skip: isRateLimitSkipped,
  keyGenerator: (req) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    return `${req.ip}:${email}`;
  },
  handler: rateLimitHandler,
});

export const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: isRateLimitSkipped,
  handler: rateLimitHandler,
});

export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: isRateLimitSkipped,
  keyGenerator: (req) => req.user?.id ?? req.ip ?? 'unknown',
  handler: rateLimitHandler,
});
