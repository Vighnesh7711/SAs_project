import mongoose from 'mongoose';
import { Result } from '../models/Result.js';
import { Student } from '../models/Student.js';
import { Subject } from '../models/Subject.js';
import { Teacher } from '../models/Teacher.js';
import { AcademicYear } from '../models/AcademicYear.js';
import { Semester } from '../models/Semester.js';
import { AuditLog } from '../models/AuditLog.js';
import { Notification } from '../models/Notification.js';

// Enter marks for a student (Teacher only)
export async function enterMarks(req, res, next) {
  try {
    const {
      studentId, subjectId, academicYear, semester, examType,
      marks, maxMarks, attendance, remarks
    } = req.body;
    
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    // Validate required fields
    if (!studentId || !subjectId || !academicYear || !semester || !examType || marks === undefined) {
      return res.status(400).json({ 
        message: 'Missing required fields: studentId, subjectId, academicYear, semester, examType, marks' 
      });
    }
    
    // Validate marks
    if (marks < 0 || marks > (maxMarks || 100)) {
      return res.status(400).json({ 
        message: 'Marks must be between 0 and maximum marks' 
      });
    }
    
    // Check if student exists
    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    // Check if subject exists
    const subject = await Subject.findById(subjectId);
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }
    
    // Check if teacher has permission to enter marks for this subject
    const teacher = await Teacher.findOne({ user: req.user.sub });
    if (!teacher) {
      return res.status(403).json({ message: 'Teacher profile not found' });
    }
    
    if (!teacher.permissions.canEnterMarks) {
      return res.status(403).json({ message: 'No permission to enter marks' });
    }
    
    // Check if teacher is assigned to this subject
    if (!teacher.subjects.includes(subjectId)) {
      return res.status(403).json({ message: 'Not assigned to this subject' });
    }
    
    // Check if result already exists
    const existingResult = await Result.findOne({
      student: studentId,
      subject: subjectId,
      examType,
      semester
    });
    
    if (existingResult) {
      return res.status(409).json({ message: 'Result already exists for this student, subject, exam type, and semester' });
    }
    
    // Create result
    const result = await Result.create({
      student: studentId,
      subject: subjectId,
      academicYear,
      semester,
      examType,
      marks,
      maxMarks: maxMarks || subject.maxMarks,
      attendance: attendance || 100,
      remarks,
      enteredBy: teacher._id,
      status: 'Draft'
    });
    
    // Log the action
    await AuditLog.logAction({
      action: 'ENTER_MARKS',
      entity: 'Result',
      entityId: result._id,
      user: req.user.sub,
      userRole: req.user.role,
      description: `Entered marks for student ${student.rollNumber} in ${subject.name}`,
      newValues: {
        student: studentId,
        subject: subjectId,
        examType,
        marks,
        maxMarks: result.maxMarks
      },
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'MEDIUM'
    });
    
    return res.status(201).json({
      id: result._id,
      student: student.rollNumber,
      subject: subject.name,
      examType: result.examType,
      marks: result.marks,
      maxMarks: result.maxMarks,
      grade: result.grade,
      isPass: result.isPass,
      status: result.status
    });
  } catch (err) {
    next(err);
  }
}

// Update marks (Teacher with permission)
export async function updateMarks(req, res, next) {
  try {
    const resultId = req.params.id;
    const { marks, maxMarks, attendance, remarks } = req.body;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    const result = await Result.findById(resultId)
      .populate('student', 'rollNumber')
      .populate('subject', 'name')
      .populate('enteredBy', 'user');
    
    if (!result) {
      return res.status(404).json({ message: 'Result not found' });
    }
    
    // Check if teacher has permission to modify marks
    const teacher = await Teacher.findOne({ user: req.user.sub });
    if (!teacher) {
      return res.status(403).json({ message: 'Teacher profile not found' });
    }
    
    if (!teacher.permissions.canModifyMarks && result.enteredBy._id.toString() !== teacher._id.toString()) {
      return res.status(403).json({ message: 'No permission to modify marks' });
    }
    
    // Store old values for audit log
    const oldValues = {
      marks: result.marks,
      maxMarks: result.maxMarks,
      attendance: result.attendance,
      remarks: result.remarks
    };
    
    // Update fields
    if (marks !== undefined) result.marks = marks;
    if (maxMarks !== undefined) result.maxMarks = maxMarks;
    if (attendance !== undefined) result.attendance = attendance;
    if (remarks !== undefined) result.remarks = remarks;
    
    await result.save();
    
    // Log the update
    await AuditLog.logAction({
      action: 'MODIFY_MARKS',
      entity: 'Result',
      entityId: resultId,
      user: req.user.sub,
      userRole: req.user.role,
      description: `Modified marks for student ${result.student.rollNumber} in ${result.subject.name}`,
      oldValues,
      newValues: {
        marks: result.marks,
        maxMarks: result.maxMarks,
        attendance: result.attendance,
        remarks: result.remarks
      },
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'HIGH'
    });
    
    return res.json({
      message: 'Marks updated successfully',
      result: {
        id: result._id,
        marks: result.marks,
        maxMarks: result.maxMarks,
        grade: result.grade,
        isPass: result.isPass,
        status: result.status
      }
    });
  } catch (err) {
    next(err);
  }
}

// Submit results for verification
export async function submitResults(req, res, next) {
  try {
    const { resultIds } = req.body;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    if (!resultIds || !Array.isArray(resultIds)) {
      return res.status(400).json({ message: 'Result IDs array is required' });
    }
    
    const results = await Result.find({ _id: { $in: resultIds } });
    
    if (results.length !== resultIds.length) {
      return res.status(404).json({ message: 'Some results not found' });
    }
    
    // Update status to Submitted
    await Result.updateMany(
      { _id: { $in: resultIds } },
      { status: 'Submitted' }
    );
    
    // Log the action
    await AuditLog.logAction({
      action: 'SUBMIT_RESULTS',
      entity: 'Result',
      entityId: resultIds[0], // Log first result ID as representative
      user: req.user.sub,
      userRole: req.user.role,
      description: `Submitted ${resultIds.length} results for verification`,
      newValues: { resultIds },
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'MEDIUM'
    });
    
    return res.json({ 
      message: `${resultIds.length} results submitted for verification`,
      submittedCount: resultIds.length
    });
  } catch (err) {
    next(err);
  }
}

// Verify results (Admin or authorized teacher)
export async function verifyResults(req, res, next) {
  try {
    const { resultIds } = req.body;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    if (!resultIds || !Array.isArray(resultIds)) {
      return res.status(400).json({ message: 'Result IDs array is required' });
    }
    
    const results = await Result.find({ _id: { $in: resultIds } });
    
    if (results.length !== resultIds.length) {
      return res.status(404).json({ message: 'Some results not found' });
    }
    
    // Update status to Verified
    await Result.updateMany(
      { _id: { $in: resultIds } },
      { 
        status: 'Verified',
        isVerified: true,
        verifiedBy: req.user.sub,
        verificationDate: new Date()
      }
    );
    
    // Log the action
    await AuditLog.logAction({
      action: 'VERIFY_RESULTS',
      entity: 'Result',
      entityId: resultIds[0],
      user: req.user.sub,
      userRole: req.user.role,
      description: `Verified ${resultIds.length} results`,
      newValues: { resultIds },
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'HIGH'
    });
    
    return res.json({ 
      message: `${resultIds.length} results verified`,
      verifiedCount: resultIds.length
    });
  } catch (err) {
    next(err);
  }
}

// Publish results (Admin only)
export async function publishResults(req, res, next) {
  try {
    const { resultIds } = req.body;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    if (!resultIds || !Array.isArray(resultIds)) {
      return res.status(400).json({ message: 'Result IDs array is required' });
    }
    
    const results = await Result.find({ _id: { $in: resultIds } });
    
    if (results.length !== resultIds.length) {
      return res.status(404).json({ message: 'Some results not found' });
    }
    
    // Update status to Published
    await Result.updateMany(
      { _id: { $in: resultIds } },
      { 
        status: 'Published',
        publishedDate: new Date(),
        publishedBy: req.user.sub
      }
    );
    
    // Get students to notify
    const studentIds = [...new Set(results.map(r => r.student.toString()))];
    
    // Create notification for students
    await Notification.createForUsers({
      title: 'Results Published',
      message: 'Your exam results have been published. Please check your student dashboard.',
      type: 'Info',
      priority: 'High',
      category: 'Academic',
      sender: req.user.sub
    }, studentIds);
    
    // Log the action
    await AuditLog.logAction({
      action: 'PUBLISH_RESULTS',
      entity: 'Result',
      entityId: resultIds[0],
      user: req.user.sub,
      userRole: req.user.role,
      description: `Published ${resultIds.length} results`,
      newValues: { resultIds },
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'HIGH'
    });
    
    return res.json({ 
      message: `${resultIds.length} results published`,
      publishedCount: resultIds.length,
      notifiedStudents: studentIds.length
    });
  } catch (err) {
    next(err);
  }
}

// Get results with filtering and pagination
export async function listResults(req, res, next) {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      studentId,
      subjectId,
      examType,
      semester,
      academicYear,
      status,
      isPass,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;
    
    // Build filter query
    const filter = {};
    
    if (search) {
      filter.$or = [
        { remarks: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (studentId) filter.student = studentId;
    if (subjectId) filter.subject = subjectId;
    if (examType) filter.examType = examType;
    if (semester) filter.semester = semester;
    if (academicYear) filter.academicYear = academicYear;
    if (status) filter.status = status;
    if (isPass !== undefined) filter.isPass = isPass === 'true';
    
    // Build sort query
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Get results with pagination
    const results = await Result.find(filter)
      .populate('student', 'rollNumber user')
      .populate('student.user', 'name')
      .populate('subject', 'name code')
      .populate('semester', 'name number')
      .populate('academicYear', 'year')
      .populate('enteredBy', 'user')
      .populate('enteredBy.user', 'name')
      .populate('verifiedBy', 'user')
      .populate('verifiedBy.user', 'name')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));
    
    // Get total count for pagination
    const total = await Result.countDocuments(filter);
    
    return res.json({
      results,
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

// Get result by ID
export async function getResult(req, res, next) {
  try {
    const result = await Result.findById(req.params.id)
      .populate('student', 'rollNumber user')
      .populate('student.user', 'name')
      .populate('subject', 'name code credits maxMarks passingMarks')
      .populate('semester', 'name number')
      .populate('academicYear', 'year')
      .populate('enteredBy', 'user')
      .populate('enteredBy.user', 'name')
      .populate('verifiedBy', 'user')
      .populate('verifiedBy.user', 'name')
      .populate('publishedBy', 'name');
    
    if (!result) {
      return res.status(404).json({ message: 'Result not found' });
    }
    
    return res.json(result);
  } catch (err) {
    next(err);
  }
}

// Bulk upload results from CSV/Excel
export async function bulkUploadResults(req, res, next) {
  try {
    const { results } = req.body;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    if (!results || !Array.isArray(results)) {
      return res.status(400).json({ message: 'Results array is required' });
    }
    
    const teacher = await Teacher.findOne({ user: req.user.sub });
    if (!teacher) {
      return res.status(403).json({ message: 'Teacher profile not found' });
    }
    
    if (!teacher.permissions.canEnterMarks) {
      return res.status(403).json({ message: 'No permission to enter marks' });
    }
    
    const createdResults = [];
    const errors = [];
    
    for (let i = 0; i < results.length; i++) {
      try {
        const resultData = results[i];
        
        // Validate required fields
        if (!resultData.studentId || !resultData.subjectId || !resultData.marks) {
          errors.push({
            row: i + 1,
            error: 'Missing required fields: studentId, subjectId, marks'
          });
          continue;
        }
        
        // Check if result already exists
        const existingResult = await Result.findOne({
          student: resultData.studentId,
          subject: resultData.subjectId,
          examType: resultData.examType || 'Final',
          semester: resultData.semester
        });
        
        if (existingResult) {
          errors.push({
            row: i + 1,
            error: 'Result already exists'
          });
          continue;
        }
        
        // Create result
        const result = await Result.create({
          student: resultData.studentId,
          subject: resultData.subjectId,
          academicYear: resultData.academicYear,
          semester: resultData.semester,
          examType: resultData.examType || 'Final',
          marks: resultData.marks,
          maxMarks: resultData.maxMarks || 100,
          attendance: resultData.attendance || 100,
          remarks: resultData.remarks,
          enteredBy: teacher._id,
          status: 'Draft'
        });
        
        createdResults.push(result);
      } catch (error) {
        errors.push({
          row: i + 1,
          error: error.message
        });
      }
    }
    
    // Log the bulk upload
    await AuditLog.logAction({
      action: 'BULK_UPLOAD',
      entity: 'Result',
      entityId: createdResults[0]?._id,
      user: req.user.sub,
      userRole: req.user.role,
      description: `Bulk uploaded ${createdResults.length} results`,
      newValues: { 
        totalRows: results.length,
        successfulRows: createdResults.length,
        errorRows: errors.length
      },
      ipAddress: clientIP,
      userAgent,
      status: errors.length === 0 ? 'SUCCESS' : 'PARTIAL_SUCCESS',
      severity: 'MEDIUM'
    });
    
    return res.json({
      message: `Bulk upload completed`,
      summary: {
        totalRows: results.length,
        successfulRows: createdResults.length,
        errorRows: errors.length
      },
      createdResults: createdResults.map(r => ({
        id: r._id,
        student: r.student,
        subject: r.subject,
        marks: r.marks,
        grade: r.grade
      })),
      errors
    });
  } catch (err) {
    next(err);
  }
}

// Get class statistics for a subject
export async function getClassStatistics(req, res, next) {
  try {
    const { subjectId, semesterId } = req.params;
    
    const subject = await Subject.findById(subjectId);
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }
    
    const statistics = await Result.getClassStatistics(subjectId, semesterId);
    
    // Get detailed results for top performers
    const topPerformers = await Result.find({
      subject: subjectId,
      semester: semesterId,
      status: 'Published'
    })
      .populate('student', 'rollNumber user')
      .populate('student.user', 'name')
      .sort({ marks: -1 })
      .limit(5);
    
    return res.json({
      subject: {
        id: subject._id,
        name: subject.name,
        code: subject.code,
        maxMarks: subject.maxMarks,
        passingMarks: subject.passingMarks
      },
      statistics: {
        ...statistics,
        topPerformers: topPerformers.map(r => ({
          student: r.student,
          marks: r.marks,
          grade: r.grade,
          percentage: r.percentage
        }))
      }
    });
  } catch (err) {
    next(err);
  }
}


