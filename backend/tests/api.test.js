import assert from 'node:assert/strict';
import http from 'node:http';
import test, { mock } from 'node:test';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { pool } from '../src/config/db.js';
import { env } from '../src/config/env.js';

async function withTestServer(fn) {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('GET /api/health returns database connected when pool.query succeeds', async () => {
  const queryMock = mock.method(pool, 'query', async () => ({ rows: [{ '?column?': 1 }] }));
  try {
    await withTestServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/health`);
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.deepEqual(body, { status: 'ok', database: 'connected' });
    });
  } finally {
    queryMock.mock.restore();
  }
});

test('Protected routes reject unauthenticated requests with 401', async () => {
  await withTestServer(async (baseUrl) => {
    for (const path of ['/api/auth/me', '/api/admin/dashboard', '/api/stores', '/api/owner/dashboard']) {
      const res = await fetch(`${baseUrl}${path}`);
      assert.equal(res.status, 401, `Expected 401 for ${path}`);
    }
  });
});

test('Role-based access control enforces 403 for mismatched roles', async () => {
  const normalUserId = '550e8400-e29b-41d4-a716-446655440001';
  const token = jwt.sign({ sub: normalUserId, role: 'NORMAL_USER' }, env.jwtSecret);

  const queryMock = mock.method(pool, 'query', async (sql) => {
    if (sql.includes('FROM users WHERE id = $1')) {
      return {
        rows: [
          {
            id: normalUserId,
            name: 'Alexander Hamilton Shopper',
            email: 'alex.user@storerate.com',
            address: '210 Market Street, Seattle, WA',
            role: 'NORMAL_USER',
            created_at: new Date().toISOString(),
          },
        ],
      };
    }
    return { rows: [] };
  });

  try {
    await withTestServer(async (baseUrl) => {
      const adminRes = await fetch(`${baseUrl}/api/admin/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(adminRes.status, 403);

      const ownerRes = await fetch(`${baseUrl}/api/owner/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(ownerRes.status, 403);
    });
  } finally {
    queryMock.mock.restore();
  }
});

test('POST /api/auth/signup validates Name, Email, Address, and Password rules', async () => {
  await withTestServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Short Name',
        email: 'bad-email',
        address: '',
        password: 'weak',
      }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.ok(body.details.name);
    assert.ok(body.details.email);
    assert.ok(body.details.address);
    assert.ok(body.details.password);
  });
});

test('PUT /api/stores/:storeId/rating rejects invalid UUID and out-of-range rating', async () => {
  const normalUserId = '550e8400-e29b-41d4-a716-446655440001';
  const storeId = '550e8400-e29b-41d4-a716-446655440099';
  const token = jwt.sign({ sub: normalUserId, role: 'NORMAL_USER' }, env.jwtSecret);

  const queryMock = mock.method(pool, 'query', async (sql) => {
    if (sql.includes('FROM users WHERE id = $1')) {
      return {
        rows: [
          {
            id: normalUserId,
            name: 'Alexander Hamilton Shopper',
            email: 'alex.user@storerate.com',
            address: '210 Market Street, Seattle, WA',
            role: 'NORMAL_USER',
            created_at: new Date().toISOString(),
          },
        ],
      };
    }
    return { rows: [] };
  });

  try {
    await withTestServer(async (baseUrl) => {
      const badUuidRes = await fetch(`${baseUrl}/api/stores/not-a-uuid/rating`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ rating: 5 }),
      });
      assert.equal(badUuidRes.status, 400);

      const badRatingRes = await fetch(`${baseUrl}/api/stores/${storeId}/rating`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ rating: 6 }),
      });
      assert.equal(badRatingRes.status, 400);
    });
  } finally {
    queryMock.mock.restore();
  }
});
