import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';
import { env } from '../config/env.js';
import {
  ConflictError,
  UnauthorizedError,
  ValidationError,
} from '../utils/errors.js';
import {
  ROLES,
  collectErrors,
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
} from '../utils/validators.js';

const BCRYPT_ROUNDS = 10;

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

function sanitizeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    address: row.address,
    role: row.role,
    createdAt: row.created_at,
  };
}

export async function signup({ name, email, address, password }) {
  const errors = collectErrors({
    name: validateName(name),
    email: validateEmail(email),
    address: validateAddress(address),
    password: validatePassword(password),
  });

  if (errors) {
    throw new ValidationError(errors);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await query(
    'SELECT id FROM users WHERE LOWER(email) = $1',
    [normalizedEmail]
  );
  if (existing.rows.length > 0) {
    throw new ConflictError('An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const { rows } = await query(
    `INSERT INTO users (name, email, password_hash, address, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, email, address, role, created_at`,
    [name.trim(), normalizedEmail, passwordHash, address.trim(), ROLES.NORMAL_USER]
  );

  const user = sanitizeUser(rows[0]);
  const token = signToken(user);
  return { token, user };
}

export async function login({ email, password }) {
  const emailError = validateEmail(email);
  const passwordError =
    typeof password !== 'string' || password.length === 0
      ? 'Password is required.'
      : null;

  const errors = collectErrors({
    email: emailError,
    password: passwordError,
  });
  if (errors) {
    throw new ValidationError(errors);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const { rows } = await query(
    `SELECT id, name, email, address, role, password_hash, created_at
     FROM users
     WHERE LOWER(email) = $1`,
    [normalizedEmail]
  );

  if (rows.length === 0) {
    throw new UnauthorizedError('Invalid email or password.');
  }

  const record = rows[0];
  const isMatch = await bcrypt.compare(password, record.password_hash);
  if (!isMatch) {
    throw new UnauthorizedError('Invalid email or password.');
  }

  const user = sanitizeUser(record);
  const token = signToken(user);
  return { token, user };
}

export async function updatePassword(userId, { currentPassword, newPassword }) {
  const errors = collectErrors({
    currentPassword:
      typeof currentPassword !== 'string' || currentPassword.length === 0
        ? 'Current password is required.'
        : null,
    newPassword: validatePassword(newPassword),
  });

  if (errors) {
    throw new ValidationError(errors);
  }

  const { rows } = await query(
    'SELECT id, password_hash FROM users WHERE id = $1',
    [userId]
  );
  if (rows.length === 0) {
    throw new UnauthorizedError('User account not found.');
  }

  const isCurrentValid = await bcrypt.compare(
    currentPassword,
    rows[0].password_hash
  );
  if (!isCurrentValid) {
    throw new ValidationError(
      { currentPassword: 'Current password is incorrect.' },
      'Current password is incorrect'
    );
  }

  const newHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await query('UPDATE users SET password_hash = $1 WHERE id = $2', [
    newHash,
    userId,
  ]);

  return { message: 'Password updated successfully.' };
}

export async function getProfile(userId) {
  const { rows } = await query(
    'SELECT id, name, email, address, role, created_at FROM users WHERE id = $1',
    [userId]
  );
  if (rows.length === 0) {
    throw new UnauthorizedError('User account not found.');
  }
  return sanitizeUser(rows[0]);
}
