import { Router } from 'express';
import { linkStudentProfile, getProfile } from '../controllers/profileController.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

export const profilesRouter = Router();

// All profile routes require authentication
profilesRouter.use(requireAuth);

// Get current user's profile
profilesRouter.get('/me', getProfile);

// Link student profile to user account (student only)
profilesRouter.post('/link-student', requireRole('student'), linkStudentProfile);