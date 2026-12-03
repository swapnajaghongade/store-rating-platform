import assert from 'node:assert/strict';
import test from 'node:test';
import { buildOrderBy, normalizeFilter } from '../src/utils/queryHelpers.js';

const COLUMNS = {
  name: 'LOWER(s.name)',
  email: 'LOWER(s.email)',
  rating: 'AVG(r.rating)',
};

test('buildOrderBy uses allow-listed columns and defaults safely', () => {
  assert.equal(
    buildOrderBy('email', 'desc', COLUMNS, 'name'),
    'LOWER(s.email) DESC NULLS LAST'
  );
  assert.equal(
    buildOrderBy('rating', 'ASC', COLUMNS, 'name'),
    'AVG(r.rating) ASC NULLS LAST'
  );
  // Injection attempt falls back to default column & ASC
  assert.equal(
    buildOrderBy('name; DROP TABLE users;--', 'INVALID', COLUMNS, 'name'),
    'LOWER(s.name) ASC NULLS LAST'
  );
});

test('normalizeFilter trims strings and returns null for empty values', () => {
  assert.equal(normalizeFilter('  coffee  '), 'coffee');
  assert.equal(normalizeFilter('   '), null);
  assert.equal(normalizeFilter(undefined), null);
});
