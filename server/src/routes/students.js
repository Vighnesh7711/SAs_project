import { Router } from 'express';
import { 
  createStudent, 
  deleteStudent, 
  getStudent, 
  listStudents, 
  updateStudent,
  getStudentResults,
  getStudentAnalytics
} from '../controllers/studentController.js';
import { requireAuth, requireRole, requirePermission } from '../middlewares/auth.js';

export const studentsRouter = Router();

// All routes require authentication
studentsRouter.use(requireAuth);

// Public routes (for students to view their own data)
studentsRouter.get('/me/results', requireRole(['student']), getStudentResults);
studentsRouter.get('/me/analytics', requireRole(['student']), getStudentAnalytics);

// Admin and teacher routes
studentsRouter.use(requireRole(['admin', 'teacher']));

// CRUD operations
studentsRouter.get('/', listStudents);
studentsRouter.post('/', requireRole(['admin']), createStudent); // Only admin can create students
studentsRouter.get('/:id', getStudent);
studentsRouter.put('/:id', updateStudent);
studentsRouter.delete('/:id', requireRole(['admin']), deleteStudent); // Only admin can delete students

// Additional routes for teachers and admins
studentsRouter.get('/:id/results', getStudentResults);
studentsRouter.get('/:id/analytics', getStudentAnalytics);



