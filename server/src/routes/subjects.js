import express from 'express';
import { Subject } from '../models/Subject.js';

export const subjectsRouter = express.Router();

// Get all subjects
subjectsRouter.get('/', async (req, res) => {
  try {
    const subjects = await Subject.find().populate('teacher').sort({ name: 1 });
    res.json(subjects);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get subject by ID
subjectsRouter.get('/:id', async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id).populate('teacher');
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }
    res.json(subject);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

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
      teacher,
      maxMarks: maxMarks || 100
    });
    
    const savedSubject = await subject.save();
    res.status(201).json(savedSubject);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Update a subject
subjectsRouter.put('/:id', async (req, res) => {
  try {
    const { name, className, teacher, maxMarks } = req.body;
    
    const updatedSubject = await Subject.findByIdAndUpdate(
      req.params.id,
      { name, className, teacher, maxMarks },
      { new: true, runValidators: true }
    );
    
    if (!updatedSubject) {
      return res.status(404).json({ message: 'Subject not found' });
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