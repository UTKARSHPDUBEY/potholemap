import { getEnv } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export function notFoundMiddleware(_req, _res, next) {
  next(new AppError(404, 'NOT_FOUND', 'Route not found'));
}

export function errorMiddleware(err, _req, res, _next) {
  const { IS_PROD } = getEnv();

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
  }

  // Mongoose duplicate key error (e.g., email unique constraint race)
  if (err?.code === 11000) {
    return res.status(409).json({
      error: {
        code: 'DUPLICATE_KEY',
        message: 'A record with that value already exists',
      },
    });
  }

  if (err?.name === 'ValidationError') {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
      },
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({
      error: {
        code: 'INVALID_ID',
        message: 'Invalid identifier format',
      },
    });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON request body',
      },
    });
  }

  if (err?.name === 'JsonWebTokenError' || err?.name === 'TokenExpiredError') {
    return res.status(401).json({
      error: {
        code: 'UNAUTHORIZED',
        message: 'Invalid or expired session',
      },
    });
  }

  if (!IS_PROD) {
    console.error('Unhandled error:', err);
  }

  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: IS_PROD ? 'An unexpected error occurred' : err?.message || 'Internal server error',
    },
  });
}
