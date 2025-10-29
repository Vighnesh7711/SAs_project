import mongoose from 'mongoose';
import { Student } from '../models/Student.js';
import { User } from '../models/User.js';
import { Result } from '../models/Result.js';
import { Subject } from '../models/Subject.js';
import { Department } from '../models/Department.js';
import { AcademicYear } from '../models/AcademicYear.js';
import { Semester } from '../models/Semester.js';
import { AuditLog } from '../models/AuditLog.js';
import { Notification } from '../models/Notification.js';

// Create a new student (Admin only)
export async function createStudent(req, res, next) {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const {
      email, password, name, rollNumber, className, section,
      department, academicYear, semester, dateOfBirth, gender,
      fatherName, motherName, guardianContact, emergencyContact,
      phoneNumber, address
    } = req.body;
    
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    // Validate required fields
    if (!email || !password || !name || !rollNumber || !className || !department || !academicYear || !semester) {
      return res.status(400).json({ 
        message: 'Missing required fields: email, password, name, rollNumber, className, department, academicYear, semester' 
      });
    }
    
    // Check if email already exists
    const existingUser = await User.findOne({ email }).session(session);
    if (existingUser) {
      return res.status(409).json({ message: 'Email already registered' });
    }
    
    // Check if roll number already exists
    const existingStudent = await Student.findOne({ rollNumber }).session(session);
    if (existingStudent) {
      return res.status(409).json({ message: 'Roll number already exists' });
    }
    
    // Create user account
    const user = await User.create([{
      email,
      passwordHash: password, // Will be hashed by pre-save middleware
      role: 'student',
      name,
      phoneNumber,
      address,
      isEmailVerified: false
    }], { session });
    
    // Create student profile
    const student = await Student.create([{
      user: user[0]._id,
      rollNumber,
      className,
      section: section || '',
      department,
      academicYear,
      semester,
      dateOfBirth,
      gender,
      fatherName,
      motherName,
      guardianContact,
      emergencyContact
    }], { session });
    
    await session.commitTransaction();
    
    // Log the action
    await AuditLog.logAction({
      action: 'CREATE',
      entity: 'Student',
      entityId: student[0]._id,
      user: req.user.sub,
      userRole: req.user.role,
      description: `Created student: ${rollNumber}`,
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'LOW'
    });
    
    // Create welcome notification
    await Notification.createForUsers({
      title: 'Welcome to Student Result Management System',
      message: `Welcome ${name}! Your student account has been created. Roll Number: ${rollNumber}`,
      type: 'Success',
      priority: 'Medium',
      category: 'Personal',
      sender: req.user.sub
    }, [user[0]._id]);
    
    return res.status(201).json({
      id: student[0]._id,
      rollNumber: student[0].rollNumber,
      name: user[0].name,
      email: user[0].email,
      className: student[0].className,
      section: student[0].section
    });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
}

// Get all students with filtering and pagination
export async function listStudents(req, res, next) {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      className,
      section,
      department,
      academicYear,
      semester,
      status,
      sortBy = 'rollNumber',
      sortOrder = 'asc'
    } = req.query;
    
    // Build filter query
    const filter = {};
    
    if (search) {
      filter.$or = [
        { rollNumber: { $regex: search, $options: 'i' } },
        { admissionNumber: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (className) filter.className = className;
    if (section) filter.section = section;
    if (department) filter.department = department;
    if (academicYear) filter.academicYear = academicYear;
    if (semester) filter.semester = semester;
    if (status) filter.status = status;
    
    // Build sort query
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Get students with pagination
    const students = await Student.find(filter)
      .populate('user', 'name email phoneNumber address isActive')
      .populate('department', 'name code')
      .populate('academicYear', 'year')
      .populate('semester', 'name number')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));
    
    // Get total count for pagination
    const total = await Student.countDocuments(filter);
    
    return res.json({
      students,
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

// Get student by ID
export async function getStudent(req, res, next) {
  try {
    const student = await Student.findById(req.params.id)
      .populate('user', 'name email phoneNumber address profilePicture isActive lastLogin')
      .populate('department', 'name code')
      .populate('academicYear', 'year')
      .populate('semester', 'name number');
    
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    // Get recent results
    const recentResults = await Result.find({ student: student._id })
      .populate('subject', 'name code')
      .populate('enteredBy', 'user')
      .sort({ createdAt: -1 })
      .limit(5);
    
    // Calculate statistics
    const totalResults = await Result.countDocuments({ student: student._id });
    const passedResults = await Result.countDocuments({ 
      student: student._id, 
      isPass: true 
    });
    
    return res.json({
      ...student.toObject(),
      statistics: {
        totalResults,
        passedResults,
        passPercentage: totalResults > 0 ? (passedResults / totalResults) * 100 : 0
      },
      recentResults
    });
  } catch (err) {
    next(err);
  }
}

// Update student information
export async function updateStudent(req, res, next) {
  try {
    const studentId = req.params.id;
    const updates = req.body;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    const student = await Student.findById(studentId).populate('user');
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    // Store old values for audit log
    const oldValues = {
      rollNumber: student.rollNumber,
      className: student.className,
      section: student.section,
      department: student.department,
      academicYear: student.academicYear,
      semester: student.semester,
      status: student.status
    };
    
    // Update student fields
    if (updates.rollNumber) student.rollNumber = updates.rollNumber;
    if (updates.className) student.className = updates.className;
    if (updates.section) student.section = updates.section;
    if (updates.department) student.department = updates.department;
    if (updates.academicYear) student.academicYear = updates.academicYear;
    if (updates.semester) student.semester = updates.semester;
    if (updates.dateOfBirth) student.dateOfBirth = updates.dateOfBirth;
    if (updates.gender) student.gender = updates.gender;
    if (updates.fatherName) student.fatherName = updates.fatherName;
    if (updates.motherName) student.motherName = updates.motherName;
    if (updates.guardianContact) student.guardianContact = updates.guardianContact;
    if (updates.emergencyContact) student.emergencyContact = updates.emergencyContact;
    if (updates.status) student.status = updates.status;
    if (updates.remarks) student.remarks = updates.remarks;
    
    // Update user fields
    if (updates.name) student.user.name = updates.name;
    if (updates.phoneNumber) student.user.phoneNumber = updates.phoneNumber;
    if (updates.address) student.user.address = updates.address;
    
    await student.user.save();
    await student.save();
    
    // Log the update
    await AuditLog.logAction({
      action: 'UPDATE',
      entity: 'Student',
      entityId: studentId,
      user: req.user.sub,
      userRole: req.user.role,
      description: `Updated student: ${student.rollNumber}`,
      oldValues,
      newValues: {
        rollNumber: student.rollNumber,
        className: student.className,
        section: student.section,
        department: student.department,
        academicYear: student.academicYear,
        semester: student.semester,
        status: student.status
      },
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'LOW'
    });
    
    return res.json({
      message: 'Student updated successfully',
      student: {
        id: student._id,
        rollNumber: student.rollNumber,
        name: student.user.name,
        className: student.className,
        section: student.section,
        status: student.status
      }
    });
  } catch (err) {
    next(err);
  }
}

// Delete student (soft delete by setting status to inactive)
export async function deleteStudent(req, res, next) {
  try {
    const studentId = req.params.id;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    const student = await Student.findById(studentId).populate('user');
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    // Soft delete - set user and student as inactive
    student.user.isActive = false;
    student.isActive = false;
    student.status = 'Dropped';
    
    await student.user.save();
    await student.save();
    
    // Log the deletion
    await AuditLog.logAction({
      action: 'DELETE',
      entity: 'Student',
      entityId: studentId,
      user: req.user.sub,
      userRole: req.user.role,
      description: `Deleted student: ${student.rollNumber}`,
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'HIGH'
    });
    
    return res.json({ message: 'Student deleted successfully' });
  } catch (err) {
    next(err);
  }
}

// Get student results
export async function getStudentResults(req, res, next) {
  try {
    const studentId = req.params.id;
    const { semester, academicYear, examType } = req.query;
    
    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    // Build filter for results
    const filter = { student: studentId };
    if (semester) filter.semester = semester;
    if (academicYear) filter.academicYear = academicYear;
    if (examType) filter.examType = examType;
    
    const results = await Result.find(filter)
      .populate('subject', 'name code credits maxMarks passingMarks')
      .populate('semester', 'name number')
      .populate('academicYear', 'year')
      .populate('enteredBy', 'user')
      .populate('enteredBy.user', 'name')
      .sort({ createdAt: -1 });
    
    // Calculate statistics
    const totalSubjects = results.length;
    const passedSubjects = results.filter(r => r.isPass).length;
    const totalMarks = results.reduce((sum, r) => sum + r.marks, 0);
    const totalMaxMarks = results.reduce((sum, r) => sum + r.maxMarks, 0);
    const averagePercentage = totalMaxMarks > 0 ? (totalMarks / totalMaxMarks) * 100 : 0;
    
    return res.json({
      results,
      statistics: {
        totalSubjects,
        passedSubjects,
        failedSubjects: totalSubjects - passedSubjects,
        passPercentage: totalSubjects > 0 ? (passedSubjects / totalSubjects) * 100 : 0,
        averagePercentage: Math.round(averagePercentage * 100) / 100,
        totalMarks,
        totalMaxMarks
      }
    });
  } catch (err) {
    next(err);
  }
}

// Get student performance analytics
export async function getStudentAnalytics(req, res, next) {
  try {
    const studentId = req.params.id;
    
    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    // Get all results for the student
    const results = await Result.find({ student: studentId })
      .populate('subject', 'name code credits')
      .populate('semester', 'name number')
      .populate('academicYear', 'year');
    
    // Group by semester
    const semesterData = {};
    results.forEach(result => {
      const semesterKey = `${result.academicYear?.year}-${result.semester?.name}`;
      if (!semesterData[semesterKey]) {
        semesterData[semesterKey] = {
          semester: result.semester,
          academicYear: result.academicYear,
          results: [],
          totalCredits: 0,
          totalGradePoints: 0
        };
      }
      
      semesterData[semesterKey].results.push(result);
      semesterData[semesterKey].totalCredits += result.subject?.credits || 1;
      semesterData[semesterKey].totalGradePoints += result.gradePoints * (result.subject?.credits || 1);
    });
    
    // Calculate SGPA for each semester
    Object.keys(semesterData).forEach(key => {
      const data = semesterData[key];
      data.sgpa = data.totalCredits > 0 ? data.totalGradePoints / data.totalCredits : 0;
    });
    
    // Calculate overall CGPA
    const totalCredits = Object.values(semesterData).reduce((sum, data) => sum + data.totalCredits, 0);
    const totalGradePoints = Object.values(semesterData).reduce((sum, data) => sum + data.totalGradePoints, 0);
    const cgpa = totalCredits > 0 ? totalGradePoints / totalCredits : 0;
    
    // Grade distribution
    const gradeDistribution = {};
    results.forEach(result => {
      gradeDistribution[result.grade] = (gradeDistribution[result.grade] || 0) + 1;
    });
    
    return res.json({
      student: {
        id: student._id,
        rollNumber: student.rollNumber,
        name: student.user?.name,
        cgpa: Math.round(cgpa * 100) / 100,
        sgpa: student.sgpa
      },
      semesterData,
      gradeDistribution,
      overallStats: {
        totalResults: results.length,
        totalCredits,
        cgpa: Math.round(cgpa * 100) / 100
      }
    });
  } catch (err) {
    next(err);
  }
}



