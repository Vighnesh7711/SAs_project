import mongoose from 'mongoose';
import { AcademicYear } from '../models/AcademicYear.js';
import { Semester } from '../models/Semester.js';
import { Student } from '../models/Student.js';
import { Teacher } from '../models/Teacher.js';
import { Subject } from '../models/Subject.js';
import { Result } from '../models/Result.js';
import { AuditLog } from '../models/AuditLog.js';

// Create academic year (Admin only)
export async function createAcademicYear(req, res, next) {
  try {
    const {
      year, startDate, endDate, description, holidays, importantDates
    } = req.body;
    
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    // Validate required fields
    if (!year || !startDate || !endDate) {
      return res.status(400).json({ 
        message: 'Missing required fields: year, startDate, endDate' 
      });
    }
    
    // Validate year format
    if (!/^\d{4}-\d{4}$/.test(year)) {
      return res.status(400).json({ 
        message: 'Year must be in format YYYY-YYYY' 
      });
    }
    
    // Validate dates
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (start >= end) {
      return res.status(400).json({ 
        message: 'Start date must be before end date' 
      });
    }
    
    // Check if academic year already exists
    const existingYear = await AcademicYear.findOne({ year });
    if (existingYear) {
      return res.status(409).json({ 
        message: 'Academic year already exists' 
      });
    }
    
    // Create academic year
    const academicYear = await AcademicYear.create({
      year,
      startDate: start,
      endDate: end,
      description,
      holidays,
      importantDates,
      isCurrent: false // Will be set to current if specified
    });
    
    // If this is set as current, update others
    if (req.body.isCurrent) {
      await AcademicYear.updateMany(
        { _id: { $ne: academicYear._id } },
        { isCurrent: false }
      );
      academicYear.isCurrent = true;
      await academicYear.save();
    }
    
    // Log the action
    await AuditLog.logAction({
      action: 'CREATE',
      entity: 'AcademicYear',
      entityId: academicYear._id,
      user: req.user.sub,
      userRole: req.user.role,
      description: `Created academic year: ${year}`,
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'LOW'
    });
    
    return res.status(201).json({
      id: academicYear._id,
      year: academicYear.year,
      startDate: academicYear.startDate,
      endDate: academicYear.endDate,
      isCurrent: academicYear.isCurrent
    });
  } catch (err) {
    next(err);
  }
}

// Get all academic years
export async function listAcademicYears(req, res, next) {
  try {
    const { page = 1, limit = 10, search, status, sortBy = 'year', sortOrder = 'desc' } = req.query;
    
    // Build filter query
    const filter = {};
    
    if (search) {
      filter.$or = [
        { year: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (status) filter.status = status;
    
    // Build sort query
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Get academic years with pagination
    const academicYears = await AcademicYear.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));
    
    // Get total count for pagination
    const total = await AcademicYear.countDocuments(filter);
    
    return res.json({
      academicYears,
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

// Get academic year by ID
export async function getAcademicYear(req, res, next) {
  try {
    const academicYear = await AcademicYear.findById(req.params.id);
    
    if (!academicYear) {
      return res.status(404).json({ message: 'Academic year not found' });
    }
    
    // Get statistics
    const studentsCount = await academicYear.getStudentsCount();
    const teachersCount = await academicYear.getTeachersCount();
    const subjectsCount = await academicYear.getSubjectsCount();
    
    // Get semesters
    const semesters = await Semester.find({ academicYear: academicYear._id })
      .sort({ number: 1 });
    
    return res.json({
      ...academicYear.toObject(),
      statistics: {
        studentsCount,
        teachersCount,
        subjectsCount,
        semestersCount: semesters.length
      },
      semesters
    });
  } catch (err) {
    next(err);
  }
}

// Update academic year
export async function updateAcademicYear(req, res, next) {
  try {
    const academicYearId = req.params.id;
    const updates = req.body;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    const academicYear = await AcademicYear.findById(academicYearId);
    if (!academicYear) {
      return res.status(404).json({ message: 'Academic year not found' });
    }
    
    // Store old values for audit log
    const oldValues = {
      year: academicYear.year,
      startDate: academicYear.startDate,
      endDate: academicYear.endDate,
      status: academicYear.status,
      isCurrent: academicYear.isCurrent
    };
    
    // Update fields
    if (updates.year) academicYear.year = updates.year;
    if (updates.startDate) academicYear.startDate = new Date(updates.startDate);
    if (updates.endDate) academicYear.endDate = new Date(updates.endDate);
    if (updates.description) academicYear.description = updates.description;
    if (updates.holidays) academicYear.holidays = updates.holidays;
    if (updates.importantDates) academicYear.importantDates = updates.importantDates;
    if (updates.status) academicYear.status = updates.status;
    if (updates.remarks) academicYear.remarks = updates.remarks;
    
    // Handle current year setting
    if (updates.isCurrent) {
      await AcademicYear.updateMany(
        { _id: { $ne: academicYear._id } },
        { isCurrent: false }
      );
      academicYear.isCurrent = true;
    }
    
    await academicYear.save();
    
    // Log the update
    await AuditLog.logAction({
      action: 'UPDATE',
      entity: 'AcademicYear',
      entityId: academicYearId,
      user: req.user.sub,
      userRole: req.user.role,
      description: `Updated academic year: ${academicYear.year}`,
      oldValues,
      newValues: {
        year: academicYear.year,
        startDate: academicYear.startDate,
        endDate: academicYear.endDate,
        status: academicYear.status,
        isCurrent: academicYear.isCurrent
      },
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'LOW'
    });
    
    return res.json({
      message: 'Academic year updated successfully',
      academicYear: {
        id: academicYear._id,
        year: academicYear.year,
        startDate: academicYear.startDate,
        endDate: academicYear.endDate,
        isCurrent: academicYear.isCurrent
      }
    });
  } catch (err) {
    next(err);
  }
}

// Create semester (Admin only)
export async function createSemester(req, res, next) {
  try {
    const {
      name, number, academicYear, startDate, endDate, examStartDate, examEndDate,
      resultDeclarationDate, description, credits, maxCredits, minCredits,
      attendanceRequired, holidays, importantDates
    } = req.body;
    
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    // Validate required fields
    if (!name || !number || !academicYear || !startDate || !endDate) {
      return res.status(400).json({ 
        message: 'Missing required fields: name, number, academicYear, startDate, endDate' 
      });
    }
    
    // Validate dates
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (start >= end) {
      return res.status(400).json({ 
        message: 'Start date must be before end date' 
      });
    }
    
    // Check if semester already exists for this academic year
    const existingSemester = await Semester.findOne({ 
      academicYear, 
      number 
    });
    
    if (existingSemester) {
      return res.status(409).json({ 
        message: 'Semester with this number already exists for this academic year' 
      });
    }
    
    // Create semester
    const semester = await Semester.create({
      name,
      number,
      academicYear,
      startDate: start,
      endDate: end,
      examStartDate: examStartDate ? new Date(examStartDate) : undefined,
      examEndDate: examEndDate ? new Date(examEndDate) : undefined,
      resultDeclarationDate: resultDeclarationDate ? new Date(resultDeclarationDate) : undefined,
      description,
      credits,
      maxCredits,
      minCredits,
      attendanceRequired,
      holidays,
      importantDates,
      isCurrent: false
    });
    
    // If this is set as current, update others in the same academic year
    if (req.body.isCurrent) {
      await Semester.updateMany(
        { 
          _id: { $ne: semester._id },
          academicYear: academicYear
        },
        { isCurrent: false }
      );
      semester.isCurrent = true;
      await semester.save();
    }
    
    // Log the action
    await AuditLog.logAction({
      action: 'CREATE',
      entity: 'Semester',
      entityId: semester._id,
      user: req.user.sub,
      userRole: req.user.role,
      description: `Created semester: ${name}`,
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'LOW'
    });
    
    return res.status(201).json({
      id: semester._id,
      name: semester.name,
      number: semester.number,
      academicYear: semester.academicYear,
      startDate: semester.startDate,
      endDate: semester.endDate,
      isCurrent: semester.isCurrent
    });
  } catch (err) {
    next(err);
  }
}

// Get all semesters
export async function listSemesters(req, res, next) {
  try {
    const { 
      page = 1, limit = 10, search, academicYear, status, 
      sortBy = 'number', sortOrder = 'asc' 
    } = req.query;
    
    // Build filter query
    const filter = {};
    
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (academicYear) filter.academicYear = academicYear;
    if (status) filter.status = status;
    
    // Build sort query
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Get semesters with pagination
    const semesters = await Semester.find(filter)
      .populate('academicYear', 'year')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));
    
    // Get total count for pagination
    const total = await Semester.countDocuments(filter);
    
    return res.json({
      semesters,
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

// Get semester by ID
export async function getSemester(req, res, next) {
  try {
    const semester = await Semester.findById(req.params.id)
      .populate('academicYear', 'year');
    
    if (!semester) {
      return res.status(404).json({ message: 'Semester not found' });
    }
    
    // Get statistics
    const studentsCount = await semester.getStudentsCount();
    const subjectsCount = await semester.getSubjectsCount();
    const resultsCount = await semester.getResultsCount();
    const averagePerformance = await semester.getAveragePerformance();
    
    return res.json({
      ...semester.toObject(),
      statistics: {
        studentsCount,
        subjectsCount,
        resultsCount,
        averagePerformance: Math.round(averagePerformance * 100) / 100
      }
    });
  } catch (err) {
    next(err);
  }
}

// Update semester
export async function updateSemester(req, res, next) {
  try {
    const semesterId = req.params.id;
    const updates = req.body;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    const semester = await Semester.findById(semesterId);
    if (!semester) {
      return res.status(404).json({ message: 'Semester not found' });
    }
    
    // Store old values for audit log
    const oldValues = {
      name: semester.name,
      number: semester.number,
      startDate: semester.startDate,
      endDate: semester.endDate,
      status: semester.status,
      isCurrent: semester.isCurrent
    };
    
    // Update fields
    if (updates.name) semester.name = updates.name;
    if (updates.number) semester.number = updates.number;
    if (updates.startDate) semester.startDate = new Date(updates.startDate);
    if (updates.endDate) semester.endDate = new Date(updates.endDate);
    if (updates.examStartDate) semester.examStartDate = new Date(updates.examStartDate);
    if (updates.examEndDate) semester.examEndDate = new Date(updates.examEndDate);
    if (updates.resultDeclarationDate) semester.resultDeclarationDate = new Date(updates.resultDeclarationDate);
    if (updates.description) semester.description = updates.description;
    if (updates.credits !== undefined) semester.credits = updates.credits;
    if (updates.maxCredits !== undefined) semester.maxCredits = updates.maxCredits;
    if (updates.minCredits !== undefined) semester.minCredits = updates.minCredits;
    if (updates.attendanceRequired !== undefined) semester.attendanceRequired = updates.attendanceRequired;
    if (updates.holidays) semester.holidays = updates.holidays;
    if (updates.importantDates) semester.importantDates = updates.importantDates;
    if (updates.status) semester.status = updates.status;
    if (updates.remarks) semester.remarks = updates.remarks;
    
    // Handle current semester setting
    if (updates.isCurrent) {
      await Semester.updateMany(
        { 
          _id: { $ne: semester._id },
          academicYear: semester.academicYear
        },
        { isCurrent: false }
      );
      semester.isCurrent = true;
    }
    
    await semester.save();
    
    // Log the update
    await AuditLog.logAction({
      action: 'UPDATE',
      entity: 'Semester',
      entityId: semesterId,
      user: req.user.sub,
      userRole: req.user.role,
      description: `Updated semester: ${semester.name}`,
      oldValues,
      newValues: {
        name: semester.name,
        number: semester.number,
        startDate: semester.startDate,
        endDate: semester.endDate,
        status: semester.status,
        isCurrent: semester.isCurrent
      },
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'LOW'
    });
    
    return res.json({
      message: 'Semester updated successfully',
      semester: {
        id: semester._id,
        name: semester.name,
        number: semester.number,
        startDate: semester.startDate,
        endDate: semester.endDate,
        isCurrent: semester.isCurrent
      }
    });
  } catch (err) {
    next(err);
  }
}


