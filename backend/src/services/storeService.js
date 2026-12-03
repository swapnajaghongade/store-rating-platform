import { query } from '../config/db.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import { buildOrderBy, normalizeFilter } from '../utils/queryHelpers.js';
import { collectErrors, validateRatingValue } from '../utils/validators.js';

const USER_STORE_SORT_COLUMNS = {
  name: 'LOWER(s.name)',
  address: 'LOWER(s.address)',
  overallRating: 'AVG(r.rating)',
  userRating: 'MAX(CASE WHEN r.user_id = $1 THEN r.rating END)',
  createdAt: 's.created_at',
};

export async function listStoresForUser(
  userId,
  { search, name, address, sortBy, sortOrder }
) {
  const params = [userId];
  const conditions = [];

  const searchFilter = normalizeFilter(search);
  if (searchFilter) {
    params.push(`%${searchFilter}%`);
    conditions.push(
      `(s.name ILIKE $${params.length} OR s.address ILIKE $${params.length})`
    );
  }

  const nameFilter = normalizeFilter(name);
  if (nameFilter) {
    params.push(`%${nameFilter}%`);
    conditions.push(`s.name ILIKE $${params.length}`);
  }

  const addressFilter = normalizeFilter(address);
  if (addressFilter) {
    params.push(`%${addressFilter}%`);
    conditions.push(`s.address ILIKE $${params.length}`);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderBy = buildOrderBy(
    sortBy,
    sortOrder,
    USER_STORE_SORT_COLUMNS,
    'name'
  );

  const { rows } = await query(
    `SELECT
       s.id,
       s.name,
       s.email,
       s.address,
       ROUND(AVG(r.rating)::numeric, 2)::float AS "overallRating",
       COUNT(r.id)::int AS "ratingCount",
       MAX(CASE WHEN r.user_id = $1 THEN r.rating END)::int AS "userRating",
       s.created_at AS "createdAt"
     FROM stores s
     LEFT JOIN ratings r ON r.store_id = s.id
     ${whereClause}
     GROUP BY s.id
     ORDER BY ${orderBy}`,
    params
  );

  return rows;
}

export async function upsertRating({ userId, storeId, rating }) {
  const errors = collectErrors({
    rating: validateRatingValue(rating),
  });
  if (errors) {
    throw new ValidationError(errors);
  }

  const storeCheck = await query('SELECT id FROM stores WHERE id = $1', [
    storeId,
  ]);
  if (storeCheck.rows.length === 0) {
    throw new NotFoundError('Store not found.');
  }

  const numericRating = Number(rating);

  await query(
    `INSERT INTO ratings (user_id, store_id, rating)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, store_id) DO UPDATE
       SET rating = EXCLUDED.rating,
           updated_at = NOW()`,
    [userId, storeId, numericRating]
  );

  const { rows } = await query(
    `SELECT
       s.id,
       s.name,
       s.address,
       ROUND(AVG(r.rating)::numeric, 2)::float AS "overallRating",
       COUNT(r.id)::int AS "ratingCount",
       MAX(CASE WHEN r.user_id = $1 THEN r.rating END)::int AS "userRating"
     FROM stores s
     LEFT JOIN ratings r ON r.store_id = s.id
     WHERE s.id = $2
     GROUP BY s.id`,
    [userId, storeId]
  );

  return rows[0];
}
