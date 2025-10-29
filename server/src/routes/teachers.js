<<<<<<< HEAD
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


=======
import express from 'express';
import { Teacher } from '../models/Teacher.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

export const teachersRouter = express.Router();

// GET /api/teachers - list teachers (admin or teacher)
teachersRouter.get('/', requireAuth, requireRole(['admin', 'teacher']), async (req, res, next) => {
  try {
    const teachers = await Teacher.find().populate('user', 'name email').sort({});

    const mapped = teachers.map((t) => ({
      id: t._id,
      name: t.user?.name || '',
      email: t.user?.email || '',
      employeeId: t.employeeId,
      subjects: t.subjects || [],
      classes: Array.isArray(t.classes) ? t.classes.map((c) => c.className || '').filter(Boolean) : []
    }));

    res.json(mapped);
  } catch (err) {
    next(err);
  }
});

// Optionally add other teacher endpoints here in future
>>>>>>> 51d91c04372a1fce309bd38cfea4ecf51ee3cb10
