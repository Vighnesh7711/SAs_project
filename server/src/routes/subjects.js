import { Router } from 'express';
import {
  createSubject,
  listSubjects,
  getSubject,
  updateSubject,
  deleteSubject,
  assignTeacher,
  getSubjectAnalytics
} from '../controllers/subjectController.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

export const subjectsRouter = Router();

// All routes require authentication
subjectsRouter.use(requireAuth);

// Public routes (for students and teachers to view subjects)
subjectsRouter.get('/', listSubjects);
subjectsRouter.get('/:id', getSubject);
subjectsRouter.get('/:id/analytics', getSubjectAnalytics);

// Admin routes
subjectsRouter.use(requireRole(['admin']));

// Subject management
subjectsRouter.post('/', createSubject);
subjectsRouter.put('/:id', updateSubject);
subjectsRouter.delete('/:id', deleteSubject);
subjectsRouter.post('/:id/assign-teacher', assignTeacher);