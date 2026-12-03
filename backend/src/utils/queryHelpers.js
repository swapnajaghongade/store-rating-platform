/**
 * Resolves a safe SQL ORDER BY expression from an allow-listed column map.
 * Prevents SQL injection when sorting dynamically by client-supplied fields.
 */
export function buildOrderBy(sortBy, sortOrder, columnMap, defaultColumn) {
  const normalizedKey = typeof sortBy === 'string' ? sortBy.trim() : '';
  const columnExpr = columnMap[normalizedKey] || columnMap[defaultColumn];
  const direction =
    typeof sortOrder === 'string' && sortOrder.toLowerCase() === 'desc'
      ? 'DESC'
      : 'ASC';
  return `${columnExpr} ${direction} NULLS LAST`;
}

/**
 * Normalizes an optional text filter for case-insensitive ILIKE queries.
 */
export function normalizeFilter(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}
