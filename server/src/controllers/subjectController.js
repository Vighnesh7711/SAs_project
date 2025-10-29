import mongoose from 'mongoose';
import { Subject } from '../models/Subject.js';
import { Department } from '../models/Department.js';
import { Teacher } from '../models/Teacher.js';
import { Student } from '../models/Student.js';
import { Result } from '../models/Result.js';
import { AcademicYear } from '../models/AcademicYear.js';
import { Semester } from '../models/Semester.js';
import { AuditLog } from '../models/AuditLog.js';

// Create subject (Admin only)
export async function createSubject(req, res, next) {
  try {
    const {
      name, code, description, department, className, semester, academicYear,
      teacher, credits, maxMarks, passingMarks, examType, isElective,
      prerequisites, objectives, syllabus, assessmentPattern
    } = req.body;
    
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    // Validate required fields
    if (!name || !code || !department || !className || !semester || !academicYear || !credits) {
      return res.status(400).json({ 
        message: 'Missing required fields: name, code, department, className, semester, academicYear, credits' 
      });
    }
    
    // Check if subject code already exists
    const existingSubject = await Subject.findOne({ code });
    if (existingSubject) {
      return res.status(409).json({ 
        message: 'Subject with this code already exists' 
      });
    }
    
    // Check if subject already exists for this department/class/semester combination
    const existingSubjectCombo = await Subject.findOne({
      department,
      className,
      semester,
      code
    });
    
    if (existingSubjectCombo) {
      return res.status(409).json({ 
        message: 'Subject already exists for this department, class, and semester combination' 
      });
    }
    
    // Create subject
    const subject = await Subject.create({
      name,
      code,
      description,
      department,
      className,
      semester,
      academicYear,
      teacher,
      credits,
      maxMarks: maxMarks || 100,
      passingMarks: passingMarks || 40,
      examType: examType || 'Theory',
      isElective: isElective || false,
      prerequisites,
      objectives,
      syllabus,
      assessmentPattern: assessmentPattern || {
        internal: 30,
        external: 70,
        assignments: 0,
        projects: 0
      }
    });
    
    // If teacher is assigned, update teacher's subjects
    if (teacher) {
      await Teacher.findByIdAndUpdate(teacher, {
        $addToSet: { subjects: subject._id }
      });
    }
    
    // Log the action
    await AuditLog.logAction({
      action: 'CREATE',
      entity: 'Subject',
      entityId: subject._id,
      user: req.user.sub,
      userRole: req.user.role,
      description: `Created subject: ${name}`,
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'LOW'
    });
    
    return res.status(201).json({
      id: subject._id,
      name: subject.name,
      code: subject.code,
      department: subject.department,
      className: subject.className,
      credits: subject.credits
    });
  } catch (err) {
    next(err);
  }
}

// Get all subjects with filtering and pagination
export async function listSubjects(req, res, next) {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      department,
      className,
      semester,
      academicYear,
      teacher,
      examType,
      isElective,
      status,
      sortBy = 'name',
      sortOrder = 'asc'
    } = req.query;
    
    // Build filter query
    const filter = {};
    
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (department) filter.department = department;
    if (className) filter.className = className;
    if (semester) filter.semester = semester;
    if (academicYear) filter.academicYear = academicYear;
    if (teacher) filter.teacher = teacher;
    if (examType) filter.examType = examType;
    if (isElective !== undefined) filter.isElective = isElective === 'true';
    if (status) filter.status = status;
    
    // Build sort query
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Get subjects with pagination
    const subjects = await Subject.find(filter)
      .populate('department', 'name code')
      .populate('teacher', 'user')
      .populate('teacher.user', 'name')
      .populate('semester', 'name number')
      .populate('academicYear', 'year')
      .populate('prerequisites', 'name code')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));
    
    // Get total count for pagination
    const total = await Subject.countDocuments(filter);
    
    return res.json({
      subjects,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    next(err);
  }
}

// Get subject by ID
export async function getSubject(req, res, next) {
  try {
    const subject = await Subject.findById(req.params.id)
      .populate('department', 'name code')
      .populate('teacher', 'user')
      .populate('teacher.user', 'name')
      .populate('semester', 'name number')
      .populate('academicYear', 'year')
      .populate('prerequisites', 'name code');
    
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }
    
    // Get statistics
    const enrolledStudentsCount = await subject.getEnrolledStudentsCount();
    const resultsCount = await subject.getResultsCount();
    const averageMarks = await subject.getAverageMarks();
    const passPercentage = await subject.getPassPercentage();
    
    return res.json({
      ...subject.toObject(),
      statistics: {
        enrolledStudentsCount,
        resultsCount,
        averageMarks: Math.round(averageMarks * 100) / 100,
        passPercentage: Math.round(passPercentage * 100) / 100
      }
    });
  } catch (err) {
    next(err);
  }
}

// Update subject
export async function updateSubject(req, res, next) {
  try {
    const subjectId = req.params.id;
    const updates = req.body;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    const subject = await Subject.findById(subjectId);
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }
    
    // Store old values for audit log
    const oldValues = {
      name: subject.name,
      code: subject.code,
      department: subject.department,
      className: subject.className,
      teacher: subject.teacher,
      credits: subject.credits,
      maxMarks: subject.maxMarks,
      passingMarks: subject.passingMarks,
      status: subject.status
    };
    
    // Update fields
    if (updates.name) subject.name = updates.name;
    if (updates.code) subject.code = updates.code;
    if (updates.description) subject.description = updates.description;
    if (updates.department) subject.department = updates.department;
    if (updates.className) subject.className = updates.className;
    if (updates.semester) subject.semester = updates.semester;
    if (updates.academicYear) subject.academicYear = updates.academicYear;
    if (updates.credits !== undefined) subject.credits = updates.credits;
    if (updates.maxMarks !== undefined) subject.maxMarks = updates.maxMarks;
    if (updates.passingMarks !== undefined) subject.passingMarks = updates.passingMarks;
    if (updates.examType) subject.examType = updates.examType;
    if (updates.isElective !== undefined) subject.isElective = updates.isElective;
    if (updates.prerequisites) subject.prerequisites = updates.prerequisites;
    if (updates.objectives) subject.objectives = updates.objectives;
    if (updates.syllabus) subject.syllabus = updates.syllabus;
    if (updates.assessmentPattern) subject.assessmentPattern = { ...subject.assessmentPattern, ...updates.assessmentPattern };
    if (updates.status) subject.status = updates.status;
    if (updates.remarks) subject.remarks = updates.remarks;
    
    // Handle teacher assignment
    if (updates.teacher !== undefined) {
      const oldTeacher = subject.teacher;
      subject.teacher = updates.teacher;
      
      // Remove from old teacher's subjects
      if (oldTeacher) {
        await Teacher.findByIdAndUpdate(oldTeacher, {
          $pull: { subjects: subjectId }
        });
      }
      
      // Add to new teacher's subjects
      if (updates.teacher) {
        await Teacher.findByIdAndUpdate(updates.teacher, {
          $addToSet: { subjects: subjectId }
        });
      }
    }
    
    await subject.save();
    
    // Log the update
    await AuditLog.logAction({
      action: 'UPDATE',
      entity: 'Subject',
      entityId: subjectId,
      user: req.user.sub,
      userRole: req.user.role,
      description: `Updated subject: ${subject.name}`,
      oldValues,
      newValues: {
        name: subject.name,
        code: subject.code,
        department: subject.department,
        className: subject.className,
        teacher: subject.teacher,
        credits: subject.credits,
        maxMarks: subject.maxMarks,
        passingMarks: subject.passingMarks,
        status: subject.status
      },
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'LOW'
    });
    
    return res.json({
      message: 'Subject updated successfully',
      subject: {
        id: subject._id,
        name: subject.name,
        code: subject.code,
        department: subject.department,
        className: subject.className,
        credits: subject.credits,
        status: subject.status
      }
    });
  } catch (err) {
    next(err);
  }
}

// Delete subject (soft delete)
export async function deleteSubject(req, res, next) {
  try {
    const subjectId = req.params.id;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    const subject = await Subject.findById(subjectId);
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }
    
    // Check if subject has results
    const resultsCount = await Result.countDocuments({ subject: subjectId });
    if (resultsCount > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete subject with existing results' 
      });
    }
    
    // Remove from teacher's subjects
    if (subject.teacher) {
      await Teacher.findByIdAndUpdate(subject.teacher, {
        $pull: { subjects: subjectId }
      });
    }
    
    // Soft delete
    subject.isActive = false;
    subject.status = 'Discontinued';
    await subject.save();
    
    // Log the deletion
    await AuditLog.logAction({
      action: 'DELETE',
      entity: 'Subject',
      entityId: subjectId,
      user: req.user.sub,
      userRole: req.user.role,
      description: `Deleted subject: ${subject.name}`,
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'HIGH'
    });
    
    return res.json({ message: 'Subject deleted successfully' });
  } catch (err) {
    next(err);
  }
}

// Assign teacher to subject
export async function assignTeacher(req, res, next) {
  try {
    const subjectId = req.params.id;
    const { teacherId } = req.body;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    if (!teacherId) {
      return res.status(400).json({ message: 'Teacher ID is required' });
    }
    
    const subject = await Subject.findById(subjectId);
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }
    
    const teacher = await Teacher.findById(teacherId);
    if (!teacher) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    // Store old teacher for audit log
    const oldTeacher = subject.teacher;
    
    // Update subject
    subject.teacher = teacherId;
    await subject.save();
    
    // Update teacher's subjects
    await Teacher.findByIdAndUpdate(teacherId, {
      $addToSet: { subjects: subjectId }
    });
    
    // Remove from old teacher's subjects if exists
    if (oldTeacher) {
      await Teacher.findByIdAndUpdate(oldTeacher, {
        $pull: { subjects: subjectId }
      });
    }
    
    // Log the action
    await AuditLog.logAction({
      action: 'ASSIGN_TEACHER',
      entity: 'Subject',
      entityId: subjectId,
      user: req.user.sub,
      userRole: req.user.role,
      description: `Assigned teacher to subject: ${subject.name}`,
      oldValues: { teacher: oldTeacher },
      newValues: { teacher: teacherId },
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'MEDIUM'
    });
    
    return res.json({ 
      message: 'Teacher assigned successfully',
      subject: {
        id: subject._id,
        name: subject.name,
        code: subject.code,
        teacher: teacherId
      }
    });
  } catch (err) {
    next(err);
  }
}

// Get subject analytics
export async function getSubjectAnalytics(req, res, next) {
  try {
    const subjectId = req.params.id;
    
    const subject = await Subject.findById(subjectId)
      .populate('department', 'name code')
      .populate('teacher', 'user')
      .populate('teacher.user', 'name')
      .populate('semester', 'name number')
      .populate('academicYear', 'year');
    
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }
    
    // Get all results for this subject
    const results = await Result.find({ subject: subjectId })
      .populate('student', 'rollNumber user')
      .populate('student.user', 'name')
      .populate('semester', 'name number')
      .populate('academicYear', 'year');
    
    // Calculate statistics
    const totalResults = results.length;
    const passedResults = results.filter(r => r.isPass).length;
    const averageMarks = totalResults > 0 ? 
      results.reduce((sum, r) => sum + r.marks, 0) / totalResults : 0;
    
    // Grade distribution
    const gradeDistribution = {};
    results.forEach(result => {
      gradeDistribution[result.grade] = (gradeDistribution[result.grade] || 0) + 1;
    });
    
    // Performance by semester
    const performanceBySemester = {};
    results.forEach(result => {
      const semesterKey = `${result.academicYear?.year}-${result.semester?.name}`;
      if (!performanceBySemester[semesterKey]) {
        performanceBySemester[semesterKey] = {
          semester: result.semester,
          academicYear: result.academicYear,
          totalStudents: 0,
          passedStudents: 0,
          totalMarks: 0,
          maxMarks: 0
        };
      }
      
      performanceBySemester[semesterKey].totalStudents++;
      performanceBySemester[semesterKey].totalMarks += result.marks;
      performanceBySemester[semesterKey].maxMarks += result.maxMarks;
      if (result.isPass) performanceBySemester[semesterKey].passedStudents++;
    });
    
    // Calculate pass percentage for each semester
    Object.keys(performanceBySemester).forEach(key => {
      const stats = performanceBySemester[key];
      stats.passPercentage = stats.totalStudents > 0 ? 
        (stats.passedStudents / stats.totalStudents) * 100 : 0;
      stats.averageMarks = stats.totalStudents > 0 ? 
        stats.totalMarks / stats.totalStudents : 0;
    });
    
    return res.json({
      subject: {
        id: subject._id,
        name: subject.name,
        code: subject.code,
        department: subject.department,
        teacher: subject.teacher,
        credits: subject.credits,
        maxMarks: subject.maxMarks,
        passingMarks: subject.passingMarks
      },
      overallStats: {
        totalResults,
        passedResults,
        failedResults: totalResults - passedResults,
        passPercentage: totalResults > 0 ? (passedResults / totalResults) * 100 : 0,
        averageMarks: Math.round(averageMarks * 100) / 100
      },
      gradeDistribution,
      performanceBySemester: Object.values(performanceBySemester)
    });
  } catch (err) {
    next(err);
  }
}


