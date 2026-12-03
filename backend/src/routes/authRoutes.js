import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/validate.js';
import {
  getProfile,
  login,
  signup,
  updatePassword,
} from '../services/authService.js';

const router = Router();

router.post(
  '/signup',
  asyncHandler(async (req, res) => {
    const result = await signup(req.body || {});
    res.status(201).json(result);
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const result = await login(req.body || {});
    res.json(result);
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await getProfile(req.user.id);
    res.json({ user });
  })
);

router.patch(
  '/password',
  requireAuth,
  asyncHandler(async (req, res) => {
    const result = await updatePassword(req.user.id, req.body || {});
    res.json(result);
  })
);

router.post('/logout', requireAuth, (_req, res) => {
  res.json({ message: 'Logged out successfully.' });
});

export default router;
