import { Router } from 'express';
import { createStudent, deleteStudent, getStudent, listStudents, updateStudent } from '../controllers/studentController.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

export const studentsRouter = Router();

// Only admin/teacher can manage students
studentsRouter.use(requireAuth, requireRole(['admin', 'teacher']));

studentsRouter.get('/', listStudents);
studentsRouter.post('/', createStudent);
studentsRouter.get('/:id', getStudent);
studentsRouter.put('/:id', updateStudent);
studentsRouter.delete('/:id', deleteStudent);



