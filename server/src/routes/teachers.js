import { Router } from 'express';
import {
  createTeacher,
  listTeachers,
  getTeacher,
  updateTeacher,
  deleteTeacher,
  assignSubjects,
  assignClasses,
  getTeacherStudents,
  getTeacherAnalytics
} from '../controllers/teacherController.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

export const teachersRouter = Router();

// All routes require authentication
teachersRouter.use(requireAuth);

// Public routes (for teachers to view their own data)
teachersRouter.get('/me/students', requireRole(['teacher']), getTeacherStudents);
teachersRouter.get('/me/analytics', requireRole(['teacher']), getTeacherAnalytics);

// Admin routes
teachersRouter.use(requireRole(['admin']));

// Teacher management
teachersRouter.get('/', listTeachers);
teachersRouter.post('/', createTeacher);
teachersRouter.get('/:id', getTeacher);
teachersRouter.put('/:id', updateTeacher);
teachersRouter.delete('/:id', deleteTeacher);

// Teacher assignments
teachersRouter.post('/:id/assign-subjects', assignSubjects);
teachersRouter.post('/:id/assign-classes', assignClasses);

// Additional routes for admins
teachersRouter.get('/:id/students', getTeacherStudents);
teachersRouter.get('/:id/analytics', getTeacherAnalytics);


