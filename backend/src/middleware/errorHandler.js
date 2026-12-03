import { AppError } from '../utils/errors.js';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  // PostgreSQL error codes
  if (err && err.code) {
    if (err.code === '23505') {
      return res.status(409).json({
        error: 'A record with this email or unique value already exists.',
      });
    }
    if (err.code === '22P02') {
      return res.status(400).json({
        error: 'Invalid identifier format.',
      });
    }
    if (err.code === '23514' || err.code === '23503') {
      return res.status(400).json({
        error: 'Request violates database integrity constraints.',
      });
    }
  }

  console.error('Unhandled error:', err);
  return res.status(500).json({
    error:
      env.nodeEnv === 'production'
        ? 'Internal server error'
        : err.message || 'Internal server error',
  });
}
