import { connectDb } from '../config/db.js';
import { RateLimitEvent } from '../models/RateLimitEvent.js';
import { AppError } from '../utils/AppError.js';

export function createRateLimiter({ prefix, windowMs, max }) {
  return async (req, res, next) => {
    try {
      await connectDb();
      const clientIp = req.ip || 'unknown';
      const key = `${prefix}:${clientIp}`;
      const now = new Date();

      const activeCount = await RateLimitEvent.countDocuments({
        key,
        expireAt: { $gt: now },
      });

      if (activeCount >= max) {
        res.set('Retry-After', String(Math.ceil(windowMs / 1000)));
        return next(
          new AppError(429, 'RATE_LIMITED', 'Too many requests. Please wait and try again.')
        );
      }

      await RateLimitEvent.create({
        key,
        expireAt: new Date(now.getTime() + windowMs),
      });

      return next();
    } catch (err) {
      return next(err);
    }
  };
}
