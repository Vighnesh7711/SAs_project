import express from 'express';
import { Result } from '../models/Result.js';
import { Student } from '../models/Student.js';
import { Subject } from '../models/Subject.js';

export const resultsRouter = express.Router();

// Get all results
resultsRouter.get('/', async (req, res) => {
  try {
    const results = await Result.find()
      .populate('student')
      .populate('subject')
      .sort({ createdAt: -1 });
    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get results by student ID
resultsRouter.get('/student/:studentId', async (req, res) => {
  try {
    const student = await Student.findOne({ rollNumber: req.params.studentId });
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    const results = await Result.find({ student: student._id })
      .populate('subject')
      .sort({ createdAt: -1 });
    res.json(results);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create a new result
resultsRouter.post('/', async (req, res) => {
  try {
    const { studentId, subjectId, marks, examType, academicYear, semester } = req.body;
    
    // Validate student and subject exist
    const student = await Student.findById(studentId);
    const subject = await Subject.findById(subjectId);
    
    if (!student || !subject) {
      return res.status(404).json({ 
        message: !student ? 'Student not found' : 'Subject not found' 
      });
    }
    
    // Check if result already exists
    const existingResult = await Result.findOne({
      student: studentId,
      subject: subjectId,
      examType,
      semester
    });
    
    if (existingResult) {
      return res.status(400).json({ message: 'Result already exists for this student, subject, exam type and semester' });
    }
    
    const result = new Result({
      student: studentId,
      subject: subjectId,
      marks,
      examType,
      academicYear,
      semester
    });
    
    const savedResult = await result.save();
    res.status(201).json(savedResult);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Update a result
resultsRouter.put('/:id', async (req, res) => {
  try {
    const { marks, examType, academicYear, semester } = req.body;
    
    const updatedResult = await Result.findByIdAndUpdate(
      req.params.id,
      { marks, examType, academicYear, semester },
      { new: true, runValidators: true }
    );
    
    if (!updatedResult) {
      return res.status(404).json({ message: 'Result not found' });
    }
    
    res.json(updatedResult);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// Delete a result
resultsRouter.delete('/:id', async (req, res) => {
  try {
    const result = await Result.findByIdAndDelete(req.params.id);
    
    if (!result) {
      return res.status(404).json({ message: 'Result not found' });
    }
    
    res.json({ message: 'Result deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});