import { Router } from 'express';
import {
  enterMarks,
  updateMarks,
  submitResults,
  verifyResults,
  publishResults,
  listResults,
  getResult,
  bulkUploadResults,
  getClassStatistics
} from '../controllers/resultController.js';
import { requireAuth, requireRole, requirePermission } from '../middlewares/auth.js';

export const resultsRouter = Router();

// All routes require authentication
resultsRouter.use(requireAuth);

// Public routes (for students to view their own results)
resultsRouter.get('/my-results', requireRole(['student']), async (req, res, next) => {
  // This will be handled by the student controller
  req.params.id = req.user.sub; // Use current user's ID
  next();
}, listResults);

// Teacher routes
resultsRouter.use(requireRole(['teacher', 'admin']));

// Mark entry and management
resultsRouter.post('/enter-marks', requirePermission('canEnterMarks'), enterMarks);
resultsRouter.put('/:id/update-marks', requirePermission('canModifyMarks'), updateMarks);
resultsRouter.post('/submit', submitResults);
resultsRouter.post('/bulk-upload', requirePermission('canEnterMarks'), bulkUploadResults);

// Admin routes
resultsRouter.use(requireRole(['admin']));

// Result verification and publishing
resultsRouter.post('/verify', verifyResults);
resultsRouter.post('/publish', publishResults);

// General result management
resultsRouter.get('/', listResults);
resultsRouter.get('/:id', getResult);
resultsRouter.get('/class-statistics/:subjectId/:semesterId', getClassStatistics);