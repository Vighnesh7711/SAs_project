import { Router } from 'express';
import {
  createDepartment,
  listDepartments,
  getDepartment,
  updateDepartment,
  deleteDepartment,
  getDepartmentAnalytics
} from '../controllers/departmentController.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

export const departmentsRouter = Router();

// All routes require authentication
departmentsRouter.use(requireAuth);

// Public routes (for all users to view departments)
departmentsRouter.get('/', listDepartments);
departmentsRouter.get('/:id', getDepartment);
departmentsRouter.get('/:id/analytics', getDepartmentAnalytics);

// Admin routes
departmentsRouter.use(requireRole(['admin']));

// Department management
departmentsRouter.post('/', createDepartment);
departmentsRouter.put('/:id', updateDepartment);
departmentsRouter.delete('/:id', deleteDepartment);


