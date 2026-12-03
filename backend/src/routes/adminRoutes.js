import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/validate.js';
import {
  createStore,
  createUser,
  getDashboardStats,
  getUserDetails,
  listStoreOwners,
  listStores,
  listUsers,
} from '../services/adminService.js';
import { ValidationError } from '../utils/errors.js';
import { ROLES, isValidUuid } from '../utils/validators.js';

const router = Router();

router.use(requireAuth, requireRole(ROLES.SYSTEM_ADMIN));

router.get(
  '/dashboard',
  asyncHandler(async (_req, res) => {
    const stats = await getDashboardStats();
    res.json(stats);
  })
);

router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const users = await listUsers(req.query);
    res.json({ users });
  })
);

router.post(
  '/users',
  asyncHandler(async (req, res) => {
    const user = await createUser(req.body || {});
    res.status(201).json({ user });
  })
);

router.get(
  '/users/:id',
  asyncHandler(async (req, res) => {
    if (!isValidUuid(req.params.id)) {
      throw new ValidationError({ id: 'Invalid user ID format.' });
    }
    const user = await getUserDetails(req.params.id);
    res.json({ user });
  })
);

router.get(
  '/stores',
  asyncHandler(async (req, res) => {
    const stores = await listStores(req.query);
    res.json({ stores });
  })
);

router.post(
  '/stores',
  asyncHandler(async (req, res) => {
    const store = await createStore(req.body || {});
    res.status(201).json({ store });
  })
);

router.get(
  '/store-owners',
  asyncHandler(async (_req, res) => {
    const owners = await listStoreOwners();
    res.json({ owners });
  })
);

export default router;
