import { Router } from 'express';
import { 
  login, 
  register, 
  refreshToken, 
  getCurrentUser, 
  resetPassword,
  logout,
  changePassword,
  updateProfile
} from '../controllers/authController.js';
import { requireAuth } from '../middlewares/auth.js';

export const authRouter = Router();

// Public routes
authRouter.post('/register', register);
authRouter.post('/login', login);
authRouter.post('/refresh-token', refreshToken);
authRouter.post('/reset-password', resetPassword);

// Protected routes
authRouter.get('/me', requireAuth, getCurrentUser);
authRouter.post('/logout', requireAuth, logout);
authRouter.post('/change-password', requireAuth, changePassword);
authRouter.put('/profile', requireAuth, updateProfile);



