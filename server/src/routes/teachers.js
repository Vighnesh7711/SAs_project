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
