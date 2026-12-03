import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'node:url';
import { pool, withTransaction } from '../config/db.js';
import { ROLES } from '../utils/validators.js';

const SEED_PASSWORD_HASH_ROUNDS = 10;

export async function seedDatabase() {
  const adminHash = await bcrypt.hash('Admin@1234', SEED_PASSWORD_HASH_ROUNDS);
  const ownerHash = await bcrypt.hash('Owner@1234', SEED_PASSWORD_HASH_ROUNDS);
  const userHash = await bcrypt.hash('User@1234', SEED_PASSWORD_HASH_ROUNDS);

  await withTransaction(async (client) => {
    const usersToSeed = [
      {
        name: 'System Platform Administrator',
        email: 'admin@storerate.com',
        passwordHash: adminHash,
        address: '100 Platform Plaza, Suite 500, San Francisco, CA 94105',
        role: ROLES.SYSTEM_ADMIN,
      },
      {
        name: 'Elena Rostova Coffee Owner',
        email: 'elena.owner@storerate.com',
        passwordHash: ownerHash,
        address: '42 Roastmaster Way, Portland, OR 97204',
        role: ROLES.STORE_OWNER,
      },
      {
        name: 'Marcus Vance Electronics Owner',
        email: 'marcus.owner@storerate.com',
        passwordHash: ownerHash,
        address: '88 Silicon Avenue, Austin, TX 78701',
        role: ROLES.STORE_OWNER,
      },
      {
        name: 'Sophia Patel Bookshop Owner',
        email: 'sophia.owner@storerate.com',
        passwordHash: ownerHash,
        address: '15 Literary Lane, Boston, MA 02108',
        role: ROLES.STORE_OWNER,
      },
      {
        name: 'Alexander Hamilton Shopper',
        email: 'alex.user@storerate.com',
        passwordHash: userHash,
        address: '210 Market Street, Apt 4B, Seattle, WA 98101',
        role: ROLES.NORMAL_USER,
      },
      {
        name: 'Priya Nair Regular Customer',
        email: 'priya.user@storerate.com',
        passwordHash: userHash,
        address: '745 Peachtree Road, Atlanta, GA 30308',
        role: ROLES.NORMAL_USER,
      },
      {
        name: 'Daniel Brooks Verified Reviewer',
        email: 'daniel.user@storerate.com',
        passwordHash: userHash,
        address: '309 Lakeshore Drive, Chicago, IL 60611',
        role: ROLES.NORMAL_USER,
      },
    ];

    const userIdsByEmail = new Map();

    for (const u of usersToSeed) {
      const res = await client.query(
        `INSERT INTO users (name, email, password_hash, address, role)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (email) DO UPDATE
           SET name = EXCLUDED.name,
               address = EXCLUDED.address,
               role = EXCLUDED.role
         RETURNING id, email`,
        [u.name, u.email.toLowerCase(), u.passwordHash, u.address, u.role]
      );
      userIdsByEmail.set(res.rows[0].email, res.rows[0].id);
    }

    const storesToSeed = [
      {
        name: 'Aurora Artisanal Coffee House',
        email: 'hello@auroracoffee.com',
        address: '42 Roastmaster Way, Portland, OR 97204',
        ownerEmail: 'elena.owner@storerate.com',
      },
      {
        name: 'Vertex Precision Electronics Hub',
        email: 'support@vertexelectronics.com',
        address: '88 Silicon Avenue, Austin, TX 78701',
        ownerEmail: 'marcus.owner@storerate.com',
      },
      {
        name: 'Beacon Hill Independent Books',
        email: 'desk@beaconhillbooks.com',
        address: '15 Literary Lane, Boston, MA 02108',
        ownerEmail: 'sophia.owner@storerate.com',
      },
      {
        name: 'Greenleaf Organic Market Co.',
        email: 'care@greenleafmarket.com',
        address: '512 Cedar Boulevard, Denver, CO 80202',
        ownerEmail: 'elena.owner@storerate.com',
      },
    ];

    const storeIdsByEmail = new Map();

    for (const s of storesToSeed) {
      const ownerId = userIdsByEmail.get(s.ownerEmail) || null;
      const res = await client.query(
        `INSERT INTO stores (name, email, address, owner_id)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (email) DO UPDATE
           SET name = EXCLUDED.name,
               address = EXCLUDED.address,
               owner_id = EXCLUDED.owner_id
         RETURNING id, email`,
        [s.name, s.email.toLowerCase(), s.address, ownerId]
      );
      storeIdsByEmail.set(res.rows[0].email, res.rows[0].id);
    }

    const ratingsToSeed = [
      ['alex.user@storerate.com', 'hello@auroracoffee.com', 5],
      ['priya.user@storerate.com', 'hello@auroracoffee.com', 4],
      ['daniel.user@storerate.com', 'hello@auroracoffee.com', 5],
      ['alex.user@storerate.com', 'support@vertexelectronics.com', 4],
      ['priya.user@storerate.com', 'support@vertexelectronics.com', 3],
      ['daniel.user@storerate.com', 'desk@beaconhillbooks.com', 5],
      ['alex.user@storerate.com', 'desk@beaconhillbooks.com', 5],
      ['priya.user@storerate.com', 'care@greenleafmarket.com', 4],
    ];

    for (const [userEmail, storeEmail, rating] of ratingsToSeed) {
      const userId = userIdsByEmail.get(userEmail);
      const storeId = storeIdsByEmail.get(storeEmail);
      if (userId && storeId) {
        await client.query(
          `INSERT INTO ratings (user_id, store_id, rating)
           VALUES ($1, $2, $3)
           ON CONFLICT (user_id, store_id) DO NOTHING`,
          [userId, storeId, rating]
        );
      }
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  seedDatabase()
    .then(async () => {
      console.log('Seed data inserted successfully.');
      await pool.end();
    })
    .catch(async (err) => {
      console.error('Seeding failed:', err);
      await pool.end();
      process.exit(1);
    });
}
