import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/validate.js';
import { getOwnerDashboard } from '../services/ownerService.js';
import { ROLES } from '../utils/validators.js';

const router = Router();

router.use(requireAuth, requireRole(ROLES.STORE_OWNER));

router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const dashboard = await getOwnerDashboard(req.user.id, req.query);
    res.json(dashboard);
  })
);

export default router;
