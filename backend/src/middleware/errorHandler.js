import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
  }

  if (err?.name === 'ZodError') {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Input validation failed',
        details: err.flatten().fieldErrors,
      },
    });
  }

  if (err?.code === 11000) {
    return res.status(409).json({
      error: {
        code: 'DUPLICATE_KEY',
        message: 'A record with this unique value already exists.',
      },
    });
  }

  if (err?.code === 121) {
    return res.status(400).json({
      error: {
        code: 'SCHEMA_VALIDATION_ERROR',
        message: 'Document failed MongoDB schema validation.',
      },
    });
  }

  if (
    err?.name === 'MongoServerSelectionError' ||
    err?.name === 'MongoNetworkError' ||
    /Server selection timeout|ECONNREFUSED/i.test(err?.message || '')
  ) {
    return res.status(503).json({
      error: {
        code: 'DATABASE_UNAVAILABLE',
        message:
          'MongoDB is unavailable. Ensure MongoDB is running and MONGODB_URI / DB_NAME are configured properly.',
      },
    });
  }

  if (err?.message === 'Not allowed by CORS') {
    return res.status(403).json({
      error: {
        code: 'CORS_FORBIDDEN',
        message: 'Origin not permitted by CORS policy.',
      },
    });
  }

  console.error('Unhandled API Error:', env.NODE_ENV === 'production' ? err?.message : err);
  return res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message:
        env.NODE_ENV === 'production'
          ? 'An unexpected internal error occurred'
          : err?.message || 'An unexpected error occurred',
    },
  });
}
