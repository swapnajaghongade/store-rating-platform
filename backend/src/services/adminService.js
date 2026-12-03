import bcrypt from 'bcryptjs';
import { query, withTransaction } from '../config/db.js';
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../utils/errors.js';
import { buildOrderBy, normalizeFilter } from '../utils/queryHelpers.js';
import {
  ROLES,
  VALID_ROLES,
  collectErrors,
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
  validateRole,
} from '../utils/validators.js';

const BCRYPT_ROUNDS = 10;

const USER_SORT_COLUMNS = {
  name: 'LOWER(u.name)',
  email: 'LOWER(u.email)',
  address: 'LOWER(u.address)',
  role: 'u.role',
  rating: "CASE WHEN u.role = 'STORE_OWNER' THEN AVG(r.rating) ELSE NULL END",
  createdAt: 'u.created_at',
};

const STORE_SORT_COLUMNS = {
  name: 'LOWER(s.name)',
  email: 'LOWER(s.email)',
  address: 'LOWER(s.address)',
  rating: 'AVG(r.rating)',
  createdAt: 's.created_at',
};

export async function getDashboardStats() {
  const { rows } = await query(`
    SELECT
      (SELECT COUNT(*)::int FROM users) AS "totalUsers",
      (SELECT COUNT(*)::int FROM stores) AS "totalStores",
      (SELECT COUNT(*)::int FROM ratings) AS "totalRatings"
  `);
  return rows[0];
}

export async function createUser({ name, email, password, address, role }) {
  const targetRole = role || ROLES.NORMAL_USER;
  const errors = collectErrors({
    name: validateName(name),
    email: validateEmail(email),
    password: validatePassword(password),
    address: validateAddress(address),
    role: validateRole(targetRole),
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
    throw new ConflictError('A user with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const { rows } = await query(
    `INSERT INTO users (name, email, password_hash, address, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, email, address, role, created_at AS "createdAt"`,
    [name.trim(), normalizedEmail, passwordHash, address.trim(), targetRole]
  );

  return rows[0];
}

export async function listUsers({
  name,
  email,
  address,
  role,
  sortBy,
  sortOrder,
}) {
  const conditions = [];
  const params = [];

  const nameFilter = normalizeFilter(name);
  if (nameFilter) {
    params.push(`%${nameFilter}%`);
    conditions.push(`u.name ILIKE $${params.length}`);
  }

  const emailFilter = normalizeFilter(email);
  if (emailFilter) {
    params.push(`%${emailFilter}%`);
    conditions.push(`u.email ILIKE $${params.length}`);
  }

  const addressFilter = normalizeFilter(address);
  if (addressFilter) {
    params.push(`%${addressFilter}%`);
    conditions.push(`u.address ILIKE $${params.length}`);
  }

  const roleFilter = normalizeFilter(role);
  if (roleFilter) {
    if (!VALID_ROLES.includes(roleFilter)) {
      throw new ValidationError({
        role: `Invalid role filter. Must be one of: ${VALID_ROLES.join(', ')}.`,
      });
    }
    params.push(roleFilter);
    conditions.push(`u.role = $${params.length}`);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderBy = buildOrderBy(sortBy, sortOrder, USER_SORT_COLUMNS, 'name');

  const { rows } = await query(
    `SELECT
       u.id,
       u.name,
       u.email,
       u.address,
       u.role,
       u.created_at AS "createdAt",
       CASE
         WHEN u.role = 'STORE_OWNER' THEN ROUND(AVG(r.rating)::numeric, 2)::float
         ELSE NULL
       END AS rating
     FROM users u
     LEFT JOIN stores s ON s.owner_id = u.id
     LEFT JOIN ratings r ON r.store_id = s.id
     ${whereClause}
     GROUP BY u.id
     ORDER BY ${orderBy}`,
    params
  );

  return rows;
}

export async function getUserDetails(userId) {
  const { rows } = await query(
    `SELECT
       u.id,
       u.name,
       u.email,
       u.address,
       u.role,
       u.created_at AS "createdAt"
     FROM users u
     WHERE u.id = $1`,
    [userId]
  );

  if (rows.length === 0) {
    throw new NotFoundError('User not found.');
  }

  const user = rows[0];

  if (user.role === ROLES.STORE_OWNER) {
    const storeRows = await query(
      `SELECT
         s.id,
         s.name,
         s.email,
         s.address,
         ROUND(AVG(r.rating)::numeric, 2)::float AS rating,
         COUNT(r.id)::int AS "ratingCount"
       FROM stores s
       LEFT JOIN ratings r ON r.store_id = s.id
       WHERE s.owner_id = $1
       GROUP BY s.id
       ORDER BY LOWER(s.name) ASC`,
      [userId]
    );

    const aggRows = await query(
      `SELECT
         ROUND(AVG(r.rating)::numeric, 2)::float AS rating,
         COUNT(r.id)::int AS "ratingCount"
       FROM stores s
       JOIN ratings r ON r.store_id = s.id
       WHERE s.owner_id = $1`,
      [userId]
    );

    user.rating = aggRows.rows[0]?.rating ?? null;
    user.ratingCount = aggRows.rows[0]?.ratingCount ?? 0;
    user.stores = storeRows.rows;
  }

  return user;
}

export async function createStore({
  name,
  email,
  address,
  ownerId,
  createOwner,
  ownerName,
  ownerEmail,
  ownerPassword,
}) {
  const fieldChecks = {
    name: validateName(name),
    email: validateEmail(email),
    address: validateAddress(address),
  };

  if (createOwner) {
    fieldChecks.ownerName = validateName(ownerName || name);
    fieldChecks.ownerEmail = validateEmail(ownerEmail || email);
    fieldChecks.ownerPassword = validatePassword(ownerPassword);
  }

  const errors = collectErrors(fieldChecks);
  if (errors) {
    throw new ValidationError(errors);
  }

  const normalizedStoreEmail = email.trim().toLowerCase();

  return withTransaction(async (client) => {
    const existingStore = await client.query(
      'SELECT id FROM stores WHERE LOWER(email) = $1',
      [normalizedStoreEmail]
    );
    if (existingStore.rows.length > 0) {
      throw new ConflictError('A store with this email already exists.');
    }

    let resolvedOwnerId = ownerId || null;

    if (createOwner) {
      const resolvedOwnerEmail = (ownerEmail || email).trim().toLowerCase();
      const existingOwner = await client.query(
        'SELECT id FROM users WHERE LOWER(email) = $1',
        [resolvedOwnerEmail]
      );
      if (existingOwner.rows.length > 0) {
        throw new ConflictError(
          'A user account with the store owner email already exists.'
        );
      }

      const passwordHash = await bcrypt.hash(ownerPassword, BCRYPT_ROUNDS);
      const ownerRes = await client.query(
        `INSERT INTO users (name, email, password_hash, address, role)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [
          (ownerName || name).trim(),
          resolvedOwnerEmail,
          passwordHash,
          address.trim(),
          ROLES.STORE_OWNER,
        ]
      );
      resolvedOwnerId = ownerRes.rows[0].id;
    } else if (resolvedOwnerId) {
      const ownerRes = await client.query(
        'SELECT id, role FROM users WHERE id = $1',
        [resolvedOwnerId]
      );
      if (ownerRes.rows.length === 0) {
        throw new ValidationError({
          ownerId: 'Selected store owner does not exist.',
        });
      }
      if (ownerRes.rows[0].role !== ROLES.STORE_OWNER) {
        throw new ValidationError({
          ownerId: 'Selected user must have the STORE_OWNER role.',
        });
      }
    }

    const storeRes = await client.query(
      `INSERT INTO stores (name, email, address, owner_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, address, owner_id AS "ownerId", created_at AS "createdAt"`,
      [name.trim(), normalizedStoreEmail, address.trim(), resolvedOwnerId]
    );

    return {
      ...storeRes.rows[0],
      rating: null,
      ratingCount: 0,
    };
  });
}

export async function listStores({
  name,
  email,
  address,
  role,
  sortBy,
  sortOrder,
}) {
  const conditions = [];
  const params = [];

  const nameFilter = normalizeFilter(name);
  if (nameFilter) {
    params.push(`%${nameFilter}%`);
    conditions.push(`s.name ILIKE $${params.length}`);
  }

  const emailFilter = normalizeFilter(email);
  if (emailFilter) {
    params.push(`%${emailFilter}%`);
    conditions.push(`s.email ILIKE $${params.length}`);
  }

  const addressFilter = normalizeFilter(address);
  if (addressFilter) {
    params.push(`%${addressFilter}%`);
    conditions.push(`s.address ILIKE $${params.length}`);
  }

  const roleFilter = normalizeFilter(role);
  if (roleFilter) {
    if (!VALID_ROLES.includes(roleFilter)) {
      throw new ValidationError({
        role: `Invalid role filter. Must be one of: ${VALID_ROLES.join(', ')}.`,
      });
    }
    params.push(roleFilter);
    conditions.push(`u.role = $${params.length}`);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderBy = buildOrderBy(sortBy, sortOrder, STORE_SORT_COLUMNS, 'name');

  const { rows } = await query(
    `SELECT
       s.id,
       s.name,
       s.email,
       s.address,
       s.owner_id AS "ownerId",
       u.name AS "ownerName",
       u.role AS "ownerRole",
       ROUND(AVG(r.rating)::numeric, 2)::float AS rating,
       COUNT(r.id)::int AS "ratingCount",
       s.created_at AS "createdAt"
     FROM stores s
     LEFT JOIN users u ON u.id = s.owner_id
     LEFT JOIN ratings r ON r.store_id = s.id
     ${whereClause}
     GROUP BY s.id, u.id
     ORDER BY ${orderBy}`,
    params
  );

  return rows;
}

export async function listStoreOwners() {
  const { rows } = await query(
    `SELECT id, name, email
     FROM users
     WHERE role = $1
     ORDER BY LOWER(name) ASC`,
    [ROLES.STORE_OWNER]
  );
  return rows;
}
