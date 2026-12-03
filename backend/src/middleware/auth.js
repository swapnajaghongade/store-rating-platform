import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { query } from '../config/db.js';
import { ForbiddenError, UnauthorizedError } from '../utils/errors.js';

export async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Missing or invalid authorization token.');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new UnauthorizedError('Missing authorization token.');
    }

    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch {
      throw new UnauthorizedError('Session expired or invalid token.');
    }

    const { rows } = await query(
      'SELECT id, name, email, address, role, created_at FROM users WHERE id = $1',
      [payload.sub]
    );

    if (rows.length === 0) {
      throw new UnauthorizedError('User account no longer exists.');
    }

    req.user = rows[0];
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError());
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ForbiddenError('You are not authorized to access this resource.')
      );
    }
    return next();
  };
}
