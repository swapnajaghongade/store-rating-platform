import { query } from '../config/db.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import { buildOrderBy, normalizeFilter } from '../utils/queryHelpers.js';
import { isValidUuid } from '../utils/validators.js';

const OWNER_RATING_SORT_COLUMNS = {
  userName: 'LOWER(u.name)',
  userEmail: 'LOWER(u.email)',
  userAddress: 'LOWER(u.address)',
  storeName: 'LOWER(s.name)',
  rating: 'r.rating',
  updatedAt: 'r.updated_at',
};

export async function getOwnerDashboard(
  ownerId,
  { storeId, name, email, address, sortBy, sortOrder } = {}
) {
  const { rows: stores } = await query(
    `SELECT
       s.id,
       s.name,
       s.email,
       s.address,
       ROUND(AVG(r.rating)::numeric, 2)::float AS "averageRating",
       COUNT(r.id)::int AS "ratingCount",
       s.created_at AS "createdAt"
     FROM stores s
     LEFT JOIN ratings r ON r.store_id = s.id
     WHERE s.owner_id = $1
     GROUP BY s.id
     ORDER BY LOWER(s.name) ASC`,
    [ownerId]
  );

  let selectedStoreId = null;
  if (storeId && typeof storeId === 'string' && storeId.trim()) {
    const trimmedStoreId = storeId.trim();
    if (!isValidUuid(trimmedStoreId)) {
      throw new ValidationError({ storeId: 'Invalid store ID format.' });
    }
    const ownsStore = stores.some((s) => s.id === trimmedStoreId);
    if (!ownsStore) {
      throw new NotFoundError('Store not found for this store owner.');
    }
    selectedStoreId = trimmedStoreId;
  }

  const params = [ownerId];
  const conditions = ['s.owner_id = $1'];

  if (selectedStoreId) {
    params.push(selectedStoreId);
    conditions.push(`s.id = $${params.length}`);
  }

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

  const whereClause = `WHERE ${conditions.join(' AND ')}`;
  const orderBy = buildOrderBy(
    sortBy,
    sortOrder,
    OWNER_RATING_SORT_COLUMNS,
    'updatedAt'
  );

  // If no explicit sort direction was provided for default updatedAt, show newest first
  const effectiveOrderBy =
    !sortBy && !sortOrder ? 'r.updated_at DESC' : orderBy;

  const { rows: ratings } = await query(
    `SELECT
       r.id,
       r.rating,
       r.created_at AS "createdAt",
       r.updated_at AS "updatedAt",
       s.id AS "storeId",
       s.name AS "storeName",
       u.id AS "userId",
       u.name AS "userName",
       u.email AS "userEmail",
       u.address AS "userAddress"
     FROM ratings r
     JOIN stores s ON s.id = r.store_id
     JOIN users u ON u.id = r.user_id
     ${whereClause}
     ORDER BY ${effectiveOrderBy}`,
    params
  );

  const summaryParams = [ownerId];
  let summaryFilter = 's.owner_id = $1';
  if (selectedStoreId) {
    summaryParams.push(selectedStoreId);
    summaryFilter += ` AND s.id = $${summaryParams.length}`;
  }

  const { rows: aggRows } = await query(
    `SELECT
       ROUND(AVG(r.rating)::numeric, 2)::float AS "averageRating",
       COUNT(r.id)::int AS "totalRatings"
     FROM stores s
     LEFT JOIN ratings r ON r.store_id = s.id
     WHERE ${summaryFilter}`,
    summaryParams
  );

  return {
    averageRating: aggRows[0]?.averageRating ?? null,
    totalRatings: aggRows[0]?.totalRatings ?? 0,
    totalStores: stores.length,
    stores,
    ratings,
  };
}
