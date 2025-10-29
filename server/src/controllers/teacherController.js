import mongoose from 'mongoose';
import { Teacher } from '../models/Teacher.js';
import { User } from '../models/User.js';
import { Student } from '../models/Student.js';
import { Subject } from '../models/Subject.js';
import { Result } from '../models/Result.js';
import { Department } from '../models/Department.js';
import { AuditLog } from '../models/AuditLog.js';
import { Notification } from '../models/Notification.js';

// Create a new teacher (Admin only)
export async function createTeacher(req, res, next) {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const {
      email, password, name, employeeId, department, designation,
      qualification, specialization = [], experience = 0,
      dateOfBirth, gender, joiningDate, emergencyContact,
      phoneNumber, address
    } = req.body;
    
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    // Validate required fields
    if (!email || !password || !name || !employeeId || !department || !designation || !qualification) {
      return res.status(400).json({ 
        message: 'Missing required fields: email, password, name, employeeId, department, designation, qualification' 
      });
    }
    
    // Check if email already exists
    const existingUser = await User.findOne({ email }).session(session);
    if (existingUser) {
      return res.status(409).json({ message: 'Email already registered' });
    }
    
    // Check if employee ID already exists
    const existingTeacher = await Teacher.findOne({ employeeId }).session(session);
    if (existingTeacher) {
      return res.status(409).json({ message: 'Employee ID already exists' });
    }
    
    // Create user account
    const user = await User.create([{
      email,
      passwordHash: password, // Will be hashed by pre-save middleware
      role: 'teacher',
      name,
      phoneNumber,
      address,
      isEmailVerified: false
    }], { session });
    
    // Create teacher profile
    const teacher = await Teacher.create([{
      user: user[0]._id,
      employeeId,
      department,
      designation,
      qualification,
      specialization,
      experience,
      dateOfBirth,
      gender,
      joiningDate: joiningDate || new Date(),
      emergencyContact
    }], { session });
    
    await session.commitTransaction();
    
    // Log the action
    await AuditLog.logAction({
      action: 'CREATE',
      entity: 'Teacher',
      entityId: teacher[0]._id,
      user: req.user.sub,
      userRole: req.user.role,
      description: `Created teacher: ${employeeId}`,
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'LOW'
    });
    
    // Create welcome notification
    await Notification.createForUsers({
      title: 'Welcome to Student Result Management System',
      message: `Welcome ${name}! Your teacher account has been created. Employee ID: ${employeeId}`,
      type: 'Success',
      priority: 'Medium',
      category: 'Personal',
      sender: req.user.sub
    }, [user[0]._id]);
    
    return res.status(201).json({
      id: teacher[0]._id,
      employeeId: teacher[0].employeeId,
      name: user[0].name,
      email: user[0].email,
      department: teacher[0].department,
      designation: teacher[0].designation
    });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
}

// Get all teachers with filtering and pagination
export async function listTeachers(req, res, next) {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      department,
      designation,
      status,
      sortBy = 'employeeId',
      sortOrder = 'asc'
    } = req.query;
    
    // Build filter query
    const filter = {};
    
    if (search) {
      filter.$or = [
        { employeeId: { $regex: search, $options: 'i' } },
        { qualification: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (department) filter.department = department;
    if (designation) filter.designation = designation;
    if (status) filter.status = status;
    
    // Build sort query
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Get teachers with pagination
    const teachers = await Teacher.find(filter)
      .populate('user', 'name email phoneNumber address isActive lastLogin')
      .populate('department', 'name code')
      .populate('subjects', 'name code')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));
    
    // Get total count for pagination
    const total = await Teacher.countDocuments(filter);
    
    return res.json({
      teachers,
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

// Get teacher by ID
export async function getTeacher(req, res, next) {
  try {
    const teacher = await Teacher.findById(req.params.id)
      .populate('user', 'name email phoneNumber address profilePicture isActive lastLogin')
      .populate('department', 'name code')
      .populate('subjects', 'name code')
      .populate('classes.academicYear', 'year')
      .populate('classes.semester', 'name number');
    
    if (!teacher) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    // Get assigned students count
    const assignedStudentsCount = await teacher.getAssignedStudentsCount();
    
    // Get recent results count
    const recentResultsCount = await teacher.getRecentResultsCount();
    
    return res.json({
      ...teacher.toObject(),
      statistics: {
        assignedStudentsCount,
        recentResultsCount,
        subjectsCount: teacher.subjects.length,
        classesCount: teacher.classes.length
      }
    });
  } catch (err) {
    next(err);
  }
}

// Update teacher information
export async function updateTeacher(req, res, next) {
  try {
    const teacherId = req.params.id;
    const updates = req.body;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    const teacher = await Teacher.findById(teacherId).populate('user');
    if (!teacher) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    // Store old values for audit log
    const oldValues = {
      employeeId: teacher.employeeId,
      department: teacher.department,
      designation: teacher.designation,
      qualification: teacher.qualification,
      status: teacher.status
    };
    
    // Update teacher fields
    if (updates.employeeId) teacher.employeeId = updates.employeeId;
    if (updates.department) teacher.department = updates.department;
    if (updates.designation) teacher.designation = updates.designation;
    if (updates.qualification) teacher.qualification = updates.qualification;
    if (updates.specialization) teacher.specialization = updates.specialization;
    if (updates.experience !== undefined) teacher.experience = updates.experience;
    if (updates.dateOfBirth) teacher.dateOfBirth = updates.dateOfBirth;
    if (updates.gender) teacher.gender = updates.gender;
    if (updates.joiningDate) teacher.joiningDate = updates.joiningDate;
    if (updates.salary !== undefined) teacher.salary = updates.salary;
    if (updates.status) teacher.status = updates.status;
    if (updates.officeLocation) teacher.officeLocation = updates.officeLocation;
    if (updates.officeHours) teacher.officeHours = updates.officeHours;
    if (updates.emergencyContact) teacher.emergencyContact = updates.emergencyContact;
    if (updates.permissions) teacher.permissions = { ...teacher.permissions, ...updates.permissions };
    if (updates.remarks) teacher.remarks = updates.remarks;
    
    // Update user fields
    if (updates.name) teacher.user.name = updates.name;
    if (updates.phoneNumber) teacher.user.phoneNumber = updates.phoneNumber;
    if (updates.address) teacher.user.address = updates.address;
    
    await teacher.user.save();
    await teacher.save();
    
    // Log the update
    await AuditLog.logAction({
      action: 'UPDATE',
      entity: 'Teacher',
      entityId: teacherId,
      user: req.user.sub,
      userRole: req.user.role,
      description: `Updated teacher: ${teacher.employeeId}`,
      oldValues,
      newValues: {
        employeeId: teacher.employeeId,
        department: teacher.department,
        designation: teacher.designation,
        qualification: teacher.qualification,
        status: teacher.status
      },
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'LOW'
    });
    
    return res.json({
      message: 'Teacher updated successfully',
      teacher: {
        id: teacher._id,
        employeeId: teacher.employeeId,
        name: teacher.user.name,
        department: teacher.department,
        designation: teacher.designation,
        status: teacher.status
      }
    });
  } catch (err) {
    next(err);
  }
}

// Delete teacher (soft delete)
export async function deleteTeacher(req, res, next) {
  try {
    const teacherId = req.params.id;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    const teacher = await Teacher.findById(teacherId).populate('user');
    if (!teacher) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    // Soft delete - set user and teacher as inactive
    teacher.user.isActive = false;
    teacher.isActive = false;
    teacher.status = 'Resigned';
    
    await teacher.user.save();
    await teacher.save();
    
    // Log the deletion
    await AuditLog.logAction({
      action: 'DELETE',
      entity: 'Teacher',
      entityId: teacherId,
      user: req.user.sub,
      userRole: req.user.role,
      description: `Deleted teacher: ${teacher.employeeId}`,
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'HIGH'
    });
    
    return res.json({ message: 'Teacher deleted successfully' });
  } catch (err) {
    next(err);
  }
}

// Assign subjects to teacher
export async function assignSubjects(req, res, next) {
  try {
    const teacherId = req.params.id;
    const { subjectIds } = req.body;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    if (!subjectIds || !Array.isArray(subjectIds)) {
      return res.status(400).json({ message: 'Subject IDs array is required' });
    }
    
    const teacher = await Teacher.findById(teacherId);
    if (!teacher) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    // Update subjects
    teacher.subjects = subjectIds;
    await teacher.save();
    
    // Update subjects to assign teacher
    await Subject.updateMany(
      { _id: { $in: subjectIds } },
      { teacher: teacherId }
    );
    
    // Log the action
    await AuditLog.logAction({
      action: 'ASSIGN_TEACHER',
      entity: 'Teacher',
      entityId: teacherId,
      user: req.user.sub,
      userRole: req.user.role,
      description: `Assigned subjects to teacher: ${teacher.employeeId}`,
      newValues: { subjectIds },
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'MEDIUM'
    });
    
    return res.json({ 
      message: 'Subjects assigned successfully',
      assignedSubjects: subjectIds.length
    });
  } catch (err) {
    next(err);
  }
}

// Assign classes to teacher
export async function assignClasses(req, res, next) {
  try {
    const teacherId = req.params.id;
    const { classes } = req.body;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    if (!classes || !Array.isArray(classes)) {
      return res.status(400).json({ message: 'Classes array is required' });
    }
    
    const teacher = await Teacher.findById(teacherId);
    if (!teacher) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    // Update classes
    teacher.classes = classes;
    await teacher.save();
    
    // Log the action
    await AuditLog.logAction({
      action: 'ASSIGN_TEACHER',
      entity: 'Teacher',
      entityId: teacherId,
      user: req.user.sub,
      userRole: req.user.role,
      description: `Assigned classes to teacher: ${teacher.employeeId}`,
      newValues: { classes },
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'MEDIUM'
    });
    
    return res.json({ 
      message: 'Classes assigned successfully',
      assignedClasses: classes.length
    });
  } catch (err) {
    next(err);
  }
}

// Get teacher's assigned students
export async function getTeacherStudents(req, res, next) {
  try {
    const teacherId = req.params.id;
    const { className, section, academicYear, semester } = req.query;
    
    const teacher = await Teacher.findById(teacherId);
    if (!teacher) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    // Build filter for students
    const filter = { isActive: true };
    
    if (className) filter.className = className;
    if (section) filter.section = section;
    if (academicYear) filter.academicYear = academicYear;
    if (semester) filter.semester = semester;
    
    // If no specific filters, get students from teacher's assigned classes
    if (!className && !section && !academicYear && !semester) {
      const classNames = teacher.classes.map(c => c.className);
      filter.className = { $in: classNames };
    }
    
    const students = await Student.find(filter)
      .populate('user', 'name email phoneNumber')
      .populate('department', 'name code')
      .populate('academicYear', 'year')
      .populate('semester', 'name number')
      .sort({ rollNumber: 1 });
    
    return res.json({
      students,
      totalCount: students.length,
      teacher: {
        id: teacher._id,
        employeeId: teacher.employeeId,
        name: teacher.user?.name
      }
    });
  } catch (err) {
    next(err);
  }
}

// Get teacher's performance analytics
export async function getTeacherAnalytics(req, res, next) {
  try {
    const teacherId = req.params.id;
    const { semester, academicYear } = req.query;
    
    const teacher = await Teacher.findById(teacherId);
    if (!teacher) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    
    // Build filter for results
    const filter = { enteredBy: teacherId };
    if (semester) filter.semester = semester;
    if (academicYear) filter.academicYear = academicYear;
    
    // Get results entered by this teacher
    const results = await Result.find(filter)
      .populate('student', 'rollNumber user')
      .populate('subject', 'name code')
      .populate('semester', 'name number')
      .populate('academicYear', 'year');
    
    // Calculate statistics
    const totalResults = results.length;
    const passedResults = results.filter(r => r.isPass).length;
    const averageMarks = totalResults > 0 ? 
      results.reduce((sum, r) => sum + r.marks, 0) / totalResults : 0;
    
    // Group by subject
    const subjectStats = {};
    results.forEach(result => {
      const subjectKey = result.subject._id.toString();
      if (!subjectStats[subjectKey]) {
        subjectStats[subjectKey] = {
          subject: result.subject,
          totalStudents: 0,
          passedStudents: 0,
          totalMarks: 0,
          maxMarks: 0
        };
      }
      
      subjectStats[subjectKey].totalStudents++;
      subjectStats[subjectKey].totalMarks += result.marks;
      subjectStats[subjectKey].maxMarks += result.maxMarks;
      if (result.isPass) subjectStats[subjectKey].passedStudents++;
    });
    
    // Calculate pass percentage for each subject
    Object.keys(subjectStats).forEach(key => {
      const stats = subjectStats[key];
      stats.passPercentage = stats.totalStudents > 0 ? 
        (stats.passedStudents / stats.totalStudents) * 100 : 0;
      stats.averageMarks = stats.totalStudents > 0 ? 
        stats.totalMarks / stats.totalStudents : 0;
    });
    
    return res.json({
      teacher: {
        id: teacher._id,
        employeeId: teacher.employeeId,
        name: teacher.user?.name,
        department: teacher.department,
        designation: teacher.designation
      },
      overallStats: {
        totalResults,
        passedResults,
        failedResults: totalResults - passedResults,
        passPercentage: totalResults > 0 ? (passedResults / totalResults) * 100 : 0,
        averageMarks: Math.round(averageMarks * 100) / 100
      },
      subjectStats: Object.values(subjectStats)
    });
  } catch (err) {
    next(err);
  }
}


