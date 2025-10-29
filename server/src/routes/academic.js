import { Router } from 'express';
import {
  createAcademicYear,
  listAcademicYears,
  getAcademicYear,
  updateAcademicYear,
  createSemester,
  listSemesters,
  getSemester,
  updateSemester
} from '../controllers/academicController.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

export const academicRouter = Router();

// All routes require authentication
academicRouter.use(requireAuth);

// Public routes (for all users to view academic data)
academicRouter.get('/years', listAcademicYears);
academicRouter.get('/years/:id', getAcademicYear);
academicRouter.get('/semesters', listSemesters);
academicRouter.get('/semesters/:id', getSemester);

// Admin routes
academicRouter.use(requireRole(['admin']));

// Academic year management
academicRouter.post('/years', createAcademicYear);
academicRouter.put('/years/:id', updateAcademicYear);

// Semester management
academicRouter.post('/semesters', createSemester);
academicRouter.put('/semesters/:id', updateSemester);


