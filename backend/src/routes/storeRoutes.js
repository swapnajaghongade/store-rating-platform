import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/validate.js';
import { listStoresForUser, upsertRating } from '../services/storeService.js';
import { ValidationError } from '../utils/errors.js';
import { ROLES, isValidUuid } from '../utils/validators.js';

const router = Router();

router.use(requireAuth, requireRole(ROLES.NORMAL_USER));

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const stores = await listStoresForUser(req.user.id, req.query);
    res.json({ stores });
  })
);

const handleUpsertRating = asyncHandler(async (req, res) => {
  if (!isValidUuid(req.params.storeId)) {
    throw new ValidationError({ storeId: 'Invalid store ID format.' });
  }
  const store = await upsertRating({
    userId: req.user.id,
    storeId: req.params.storeId,
    rating: req.body?.rating,
  });
  res.json({ store });
});

router.post('/:storeId/rating', handleUpsertRating);
router.put('/:storeId/rating', handleUpsertRating);

export default router;
