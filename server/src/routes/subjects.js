<<<<<<< HEAD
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
=======
import express from 'express';
import { Subject } from '../models/Subject.js';
import { Teacher } from '../models/Teacher.js';
>>>>>>> 51d91c04372a1fce309bd38cfea4ecf51ee3cb10

export const subjectsRouter = Router();

// All routes require authentication
subjectsRouter.use(requireAuth);

// Public routes (for students and teachers to view subjects)
subjectsRouter.get('/', listSubjects);
subjectsRouter.get('/:id', getSubject);
subjectsRouter.get('/:id/analytics', getSubjectAnalytics);

<<<<<<< HEAD
// Admin routes
subjectsRouter.use(requireRole(['admin']));

// Subject management
subjectsRouter.post('/', createSubject);
subjectsRouter.put('/:id', updateSubject);
subjectsRouter.delete('/:id', deleteSubject);
subjectsRouter.post('/:id/assign-teacher', assignTeacher);
=======
// Create a new subject
subjectsRouter.post('/', async (req, res) => {
  try {
    const { name, code, className, teacher, maxMarks } = req.body;
    
    // Check if subject code already exists
    const existingSubject = await Subject.findOne({ code });
    if (existingSubject) {
      return res.status(400).json({ message: 'Subject with this code already exists' });
    }
    
    const subject = new Subject({
      name,
      code,
      className,
      teacher: teacher || null,
      maxMarks: maxMarks || 100
    });
    
    const savedSubject = await subject.save();

    // If a teacher is assigned, ensure the teacher has this class tracked
    if (teacher) {
      const t = await Teacher.findById(teacher);
      if (t) {
        const classes = Array.isArray(t.classes) ? t.classes : [];
        const hasClass = classes.some((c) => (c.className === className));
        if (!hasClass) {
          t.classes.push({ className });
          await t.save();
        }
      }
    }
    res.status(201).json(savedSubject);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Update a subject
subjectsRouter.put('/:id', async (req, res) => {
  try {
    const { name, className, teacher, maxMarks } = req.body;

    const subj = await Subject.findById(req.params.id);
    if (!subj) return res.status(404).json({ message: 'Subject not found' });

    const prevTeacher = subj.teacher ? String(subj.teacher) : null;
    const prevClassName = subj.className;

    subj.name = name ?? subj.name;
    subj.className = className ?? subj.className;
    // Allow unassigning teacher by passing null or empty string
    if (teacher === null || teacher === '' || teacher === undefined) {
      subj.teacher = null;
    } else {
      subj.teacher = teacher;
    }
    if (typeof maxMarks !== 'undefined') subj.maxMarks = maxMarks;

    const updatedSubject = await subj.save();

    // Maintain Teacher.classes mapping
    const nextTeacher = updatedSubject.teacher ? String(updatedSubject.teacher) : null;
    const nextClassName = updatedSubject.className;

    // If teacher changed or class changed, update mappings
    if (prevTeacher && (prevTeacher !== nextTeacher || prevClassName !== nextClassName)) {
      const tPrev = await Teacher.findById(prevTeacher);
      if (tPrev) {
        tPrev.classes = (tPrev.classes || []).filter((c) => c.className !== prevClassName);
        await tPrev.save();
      }
    }
    if (nextTeacher) {
      const tNext = await Teacher.findById(nextTeacher);
      if (tNext) {
        const classes = Array.isArray(tNext.classes) ? tNext.classes : [];
        const hasClass = classes.some((c) => (c.className === nextClassName));
        if (!hasClass) {
          tNext.classes.push({ className: nextClassName });
          await tNext.save();
        }
      }
    }

    res.json(updatedSubject);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Delete a subject
subjectsRouter.delete('/:id', async (req, res) => {
  try {
    const subject = await Subject.findByIdAndDelete(req.params.id);
    
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }
    
    res.json({ message: 'Subject deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});
>>>>>>> 51d91c04372a1fce309bd38cfea4ecf51ee3cb10
