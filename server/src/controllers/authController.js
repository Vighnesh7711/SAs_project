import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { User } from '../models/User.js';
import { Student } from '../models/Student.js';
import { Teacher } from '../models/Teacher.js';
import { Department } from '../models/Department.js';
import { AcademicYear } from '../models/AcademicYear.js';
import { Semester } from '../models/Semester.js';
import { AuditLog } from '../models/AuditLog.js';
import { Notification } from '../models/Notification.js';
import mongoose from 'mongoose';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1d';
const REFRESH_TOKEN_EXPIRES_IN = process.env.REFRESH_TOKEN_EXPIRES_IN || '7d';
const BCRYPT_COST_FACTOR = parseInt(process.env.BCRYPT_COST || '12', 10); // Higher for production

// Password validation
function validatePassword(password) {
  if (password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters long' };
  }
  
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one letter and one number' };
  }
  
  return { valid: true };
}

// Email normalization
function normalizeEmail(email) {
  return email.toLowerCase().trim();
}

export async function register(req, res, next) {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    let { email, password, role, name, phoneNumber, address } = req.body;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    // Validate required fields
    if (!email || !password || !role || !name) {
      await AuditLog.logAction({
        action: 'REGISTER',
        entity: 'User',
        entityId: null,
        user: null,
        userRole: 'anonymous',
        description: 'Registration attempt with missing required fields',
        ipAddress: clientIP,
        userAgent,
        status: 'FAILED',
        errorMessage: 'Missing required fields',
        severity: 'MEDIUM'
      });
      
      return res.status(400).json({ message: 'Missing required fields' });
    }
    
    // Normalize email
    email = normalizeEmail(email);
    name = name.trim();
    
    // Validate role - only student and teacher roles allowed for registration
    if (!['student', 'teacher'].includes(role)) {
      await AuditLog.logAction({
        action: 'REGISTER',
        entity: 'User',
        entityId: null,
        user: null,
        userRole: 'anonymous',
        description: `Registration attempt with invalid role: ${role}`,
        ipAddress: clientIP,
        userAgent,
        status: 'FAILED',
        errorMessage: 'Invalid role',
        severity: 'HIGH'
      });
      
      return res.status(400).json({ message: 'Invalid role. Only student and teacher roles are allowed.' });
    }
    
    // Validate password
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      await AuditLog.logAction({
        action: 'REGISTER',
        entity: 'User',
        entityId: null,
        user: null,
        userRole: 'anonymous',
        description: 'Registration attempt with weak password',
        ipAddress: clientIP,
        userAgent,
        status: 'FAILED',
        errorMessage: passwordValidation.message,
        severity: 'MEDIUM'
      });
      
      return res.status(400).json({ message: passwordValidation.message });
    }
    
    // Check for existing user
    const existing = await User.findOne({ email }).session(session);
    if (existing) {
      await AuditLog.logAction({
        action: 'REGISTER',
        entity: 'User',
        entityId: null,
        user: null,
        userRole: 'anonymous',
        description: `Registration attempt with existing email: ${email}`,
        ipAddress: clientIP,
        userAgent,
        status: 'FAILED',
        errorMessage: 'Email already registered',
        severity: 'MEDIUM'
      });
      
      return res.status(409).json({ message: 'Email already registered' });
    }
    
    // Hash password with higher cost factor for security
    const passwordHash = await bcrypt.hash(password, BCRYPT_COST_FACTOR);
    
    // Create user
    const user = await User.create([{ 
      email, 
      passwordHash, 
      role, 
      name,
      phoneNumber,
      address,
      isEmailVerified: false
    }], { session });
    
    let profileData = {};
    
    // Create role-specific profile
    if (role === 'student') {
      const { 
        rollNumber, 
        className, 
        section 
      } = req.body;
      
      if (!rollNumber || !className) {
        await session.abortTransaction();
        
        await AuditLog.logAction({
          action: 'REGISTER',
          entity: 'User',
          entityId: null,
          user: null,
          userRole: 'anonymous',
          description: 'Student registration with missing required fields',
          ipAddress: clientIP,
          userAgent,
          status: 'FAILED',
          errorMessage: 'Missing student required fields',
          severity: 'MEDIUM'
        });
        
        return res.status(400).json({ message: 'Student registration requires roll number and class' });
      }
      
      // Check if roll number already exists
      const existingStudent = await Student.findOne({ rollNumber }).session(session);
      if (existingStudent) {
        await session.abortTransaction();
        
        await AuditLog.logAction({
          action: 'REGISTER',
          entity: 'User',
          entityId: null,
          user: null,
          userRole: 'anonymous',
          description: `Student registration with existing roll number: ${rollNumber}`,
          ipAddress: clientIP,
          userAgent,
          status: 'FAILED',
          errorMessage: 'Roll number already registered',
          severity: 'MEDIUM'
        });
        
        return res.status(409).json({ message: 'Roll number already registered' });
      }
      
      // Get default department, academic year, and semester for new students
      let defaultDepartment = await Department.findOne({}).session(session);
      let defaultAcademicYear = await AcademicYear.findOne({}).session(session);
      let defaultSemester = await Semester.findOne({}).session(session);
      
      // If no defaults exist, create them
      if (!defaultDepartment) {
        const createdDept = await Department.create([{
          name: 'General',
          code: 'GEN',
          description: 'General Department'
        }], { session });
        defaultDepartment = createdDept[0];
      }
      
      if (!defaultAcademicYear) {
        const currentYear = new Date().getFullYear();
        const nextYear = currentYear + 1;
        const createdYear = await AcademicYear.create([{
          year: `${currentYear}-${nextYear}`,
          startDate: new Date(currentYear, 0, 1),
          endDate: new Date(nextYear, 11, 31),
          isActive: true,
          isCurrent: true
        }], { session });
        defaultAcademicYear = createdYear[0];
      }
      
      if (!defaultSemester) {
        const createdSemester = await Semester.create([{
          name: 'Semester 1',
          number: 1,
          academicYear: defaultAcademicYear._id,
          startDate: new Date(),
          endDate: new Date(Date.now() + 6 * 30 * 24 * 60 * 60 * 1000), // 6 months from now
          isActive: true,
          isCurrent: true
        }], { session });
        defaultSemester = createdSemester[0];
      }
      
      const student = await Student.create([{
        user: user[0]._id,
        rollNumber: rollNumber.toUpperCase(),
        className,
        section: section || 'A',
        department: defaultDepartment._id,
        academicYear: defaultAcademicYear._id,
        semester: defaultSemester._id,
        gender: 'Other' // Default gender, can be updated later
      }], { session });
      
      profileData = {
        studentId: student[0]._id,
        rollNumber: student[0].rollNumber,
        className: student[0].className,
        section: student[0].section
      };
      
    } else if (role === 'teacher') {
      const { 
        employeeId
      } = req.body;
      
      if (!employeeId) {
        await session.abortTransaction();
        
        await AuditLog.logAction({
          action: 'REGISTER',
          entity: 'User',
          entityId: null,
          user: null,
          userRole: 'anonymous',
          description: 'Teacher registration with missing required fields',
          ipAddress: clientIP,
          userAgent,
          status: 'FAILED',
          errorMessage: 'Missing teacher required fields',
          severity: 'MEDIUM'
        });
        
        return res.status(400).json({ message: 'Teacher registration requires employee ID' });
      }
      
      // Check if employee ID already exists
      const existingTeacher = await Teacher.findOne({ employeeId }).session(session);
      if (existingTeacher) {
        await session.abortTransaction();
        
        await AuditLog.logAction({
          action: 'REGISTER',
          entity: 'User',
          entityId: null,
          user: null,
          userRole: 'anonymous',
          description: `Teacher registration with existing employee ID: ${employeeId}`,
          ipAddress: clientIP,
          userAgent,
          status: 'FAILED',
          errorMessage: 'Employee ID already registered',
          severity: 'MEDIUM'
        });
        
        return res.status(409).json({ message: 'Employee ID already registered' });
      }
      
      // Get default department for new teachers
      let defaultDepartment = await Department.findOne({}).session(session);
      
      // If no default department exists, create it
      if (!defaultDepartment) {
        const createdDept = await Department.create([{
          name: 'General',
          code: 'GEN',
          description: 'General Department'
        }], { session });
        defaultDepartment = createdDept[0];
      }
      
      const teacher = await Teacher.create([{
        user: user[0]._id,
        employeeId: employeeId.toUpperCase(),
        department: defaultDepartment._id,
        designation: 'Lecturer', // Default designation
        qualification: 'Bachelor\'s Degree', // Default qualification
        gender: 'Other' // Default gender, can be updated later
      }], { session });
      
      profileData = {
        teacherId: teacher[0]._id,
        employeeId: teacher[0].employeeId,
        department: teacher[0].department,
        designation: teacher[0].designation
      };
    }
    
    await session.commitTransaction();
    
    // Log successful registration
    await AuditLog.logAction({
      action: 'REGISTER',
      entity: 'User',
      entityId: user[0]._id,
      user: user[0]._id,
      userRole: user[0].role,
      description: 'Successful user registration',
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'LOW',
      metadata: {
        registrationTime: new Date().toISOString(),
        ...profileData
      }
    });
    
    // Create welcome notification
    await Notification.createForUsers({
      title: 'Welcome to Student Result Management System',
      message: `Welcome ${name}! Your account has been successfully created. Please complete your profile and verify your email address.`,
      type: 'Success',
      priority: 'Medium',
      category: 'Personal',
      sender: user[0]._id
    }, [user[0]._id]);
    
    return res.status(201).json({ 
      id: user[0]._id, 
      email: user[0].email, 
      role: user[0].role, 
      name: user[0].name,
      ...profileData
    });
  } catch (err) {
    await session.abortTransaction();
    
    await AuditLog.logAction({
      action: 'REGISTER',
      entity: 'User',
      entityId: null,
      user: null,
      userRole: 'anonymous',
      description: 'Registration failed due to server error',
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent') || '',
      status: 'FAILED',
      errorMessage: err.message,
      severity: 'HIGH'
    });
    
    next(err);
  } finally {
    session.endSession();
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    if (!email || !password) {
      await AuditLog.logAction({
        action: 'LOGIN',
        entity: 'User',
        entityId: null,
        user: null,
        userRole: 'anonymous',
        description: 'Login attempt with missing credentials',
        ipAddress: clientIP,
        userAgent,
        status: 'FAILED',
        errorMessage: 'Missing email or password',
        severity: 'MEDIUM'
      });
      
      return res.status(400).json({ message: 'Email and password are required' });
    }
    
    // Normalize email
    const normalizedEmail = normalizeEmail(email);
    
    // Find user
    const user = await User.findOne({ email: normalizedEmail });
    
    if (!user) {
      await AuditLog.logAction({
        action: 'LOGIN',
        entity: 'User',
        entityId: null,
        user: null,
        userRole: 'anonymous',
        description: `Login attempt with non-existent email: ${normalizedEmail}`,
        ipAddress: clientIP,
        userAgent,
        status: 'FAILED',
        errorMessage: 'User not found',
        severity: 'MEDIUM'
      });
      
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    // Check if user is active
    if (!user.isActive) {
      await AuditLog.logAction({
        action: 'LOGIN',
        entity: 'User',
        entityId: user._id,
        user: user._id,
        userRole: user.role,
        description: 'Login attempt by inactive user',
        ipAddress: clientIP,
        userAgent,
        status: 'FAILED',
        errorMessage: 'Account is inactive',
        severity: 'HIGH'
      });
      
      return res.status(401).json({ message: 'Account is inactive. Please contact administrator.' });
    }
    
    // Verify password with timing-attack safe comparison
    const ok = await user.verifyPassword(password);
    
    if (!ok) {
      await AuditLog.logAction({
        action: 'LOGIN',
        entity: 'User',
        entityId: user._id,
        user: user._id,
        userRole: user.role,
        description: 'Login attempt with incorrect password',
        ipAddress: clientIP,
        userAgent,
        status: 'FAILED',
        errorMessage: 'Invalid password',
        severity: 'MEDIUM'
      });
      
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate JWT with role and user ID
    const token = jwt.sign(
      { 
        sub: user._id, 
        role: user.role,
        email: user.email,
        iat: Math.floor(Date.now() / 1000)
      }, 
      JWT_SECRET, 
      { expiresIn: JWT_EXPIRES_IN }
    );
    
    // Generate refresh token
    const refreshToken = jwt.sign(
      { 
        sub: user._id,
        type: 'refresh',
        iat: Math.floor(Date.now() / 1000)
      },
      JWT_SECRET,
      { expiresIn: REFRESH_TOKEN_EXPIRES_IN }
    );
    
    // Log successful login
    await AuditLog.logAction({
      action: 'LOGIN',
      entity: 'User',
      entityId: user._id,
      user: user._id,
      userRole: user.role,
      description: 'Successful login',
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'LOW',
      metadata: {
        sessionId: crypto.randomUUID(),
        loginTime: new Date().toISOString()
      }
    });
    
    // Get profile data based on role
    let profileData = {};
    
    if (user.role === 'student') {
      const student = await Student.findOne({ user: user._id })
        .populate('department', 'name code')
        .populate('academicYear', 'year')
        .populate('semester', 'name number');
      
      if (student) {
        profileData = {
          studentId: student._id,
          rollNumber: student.rollNumber,
          className: student.className,
          section: student.section,
          department: student.department,
          academicYear: student.academicYear,
          semester: student.semester,
          cgpa: student.cgpa,
          sgpa: student.sgpa
        };
      }
    } else if (user.role === 'teacher') {
      const teacher = await Teacher.findOne({ user: user._id })
        .populate('department', 'name code')
        .populate('subjects', 'name code')
        .populate('classes.academicYear', 'year')
        .populate('classes.semester', 'name number');
      
      if (teacher) {
        profileData = {
          teacherId: teacher._id,
          employeeId: teacher.employeeId,
          department: teacher.department,
          designation: teacher.designation,
          subjects: teacher.subjects,
          classes: teacher.classes,
          permissions: teacher.permissions
        };
      }
    }
    
    // Return user data with token
    return res.json({ 
      token, 
      refreshToken,
      user: { 
        id: user._id, 
        email: user.email, 
        role: user.role, 
        name: user.name,
        isActive: user.isActive,
        lastLogin: user.lastLogin,
        ...profileData
      } 
    });
  } catch (err) {
    await AuditLog.logAction({
      action: 'LOGIN',
      entity: 'User',
      entityId: null,
      user: null,
      userRole: 'anonymous',
      description: 'Login attempt failed due to server error',
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent') || '',
      status: 'FAILED',
      errorMessage: err.message,
      severity: 'HIGH'
    });
    
    next(err);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }
    
    // Normalize email
    const normalizedEmail = email.toLowerCase().trim();
    
    // Check if user exists
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      // Don't reveal that the user doesn't exist for security reasons
      return res.status(200).json({ message: 'If your email is registered, you will receive a password reset link' });
    }
    
    // In a real implementation, generate a reset token and send an email
    // For now, we'll just return a success message
    
    return res.status(200).json({ message: 'If your email is registered, you will receive a password reset link' });
  } catch (err) {
    next(err);
  }
}

export async function refreshToken(req, res, next) {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(400).json({ message: 'Refresh token is required' });
    }
    
    // Verify refresh token
    const payload = jwt.verify(refreshToken, JWT_SECRET);
    
    // Get user
    const user = await User.findById(payload.sub);
    if (!user) {
      return res.status(401).json({ message: 'Invalid token' });
    }
    
    // Generate new access token
    const token = jwt.sign(
      { 
        sub: user._id, 
        role: user.role,
        email: user.email
      }, 
      JWT_SECRET, 
      { expiresIn: JWT_EXPIRES_IN }
    );
    
    return res.json({ token });
  } catch (err) {
    return res.status(401).json({ message: 'Invalid refresh token' });
  }
}

export async function logout(req, res, next) {
  try {
    const userId = req.user.sub;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    // Log logout action
    await AuditLog.logAction({
      action: 'LOGOUT',
      entity: 'User',
      entityId: userId,
      user: userId,
      userRole: req.user.role,
      description: 'User logout',
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'LOW'
    });
    
    // In a production environment, you would invalidate the token here
    // For now, we'll just return a success message
    return res.json({ message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const userId = req.user.sub;
    const { currentPassword, newPassword } = req.body;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required' });
    }
    
    // Validate new password
    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.valid) {
      return res.status(400).json({ message: passwordValidation.message });
    }
    
    // Get user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Verify current password
    const isCurrentPasswordValid = await user.verifyPassword(currentPassword);
    if (!isCurrentPasswordValid) {
      await AuditLog.logAction({
        action: 'CHANGE_PASSWORD',
        entity: 'User',
        entityId: userId,
        user: userId,
        userRole: req.user.role,
        description: 'Password change attempt with incorrect current password',
        ipAddress: clientIP,
        userAgent,
        status: 'FAILED',
        errorMessage: 'Incorrect current password',
        severity: 'HIGH'
      });
      
      return res.status(401).json({ message: 'Current password is incorrect' });
    }
    
    // Hash new password
    const newPasswordHash = await bcrypt.hash(newPassword, BCRYPT_COST_FACTOR);
    
    // Update password
    user.passwordHash = newPasswordHash;
    await user.save();
    
    // Log successful password change
    await AuditLog.logAction({
      action: 'CHANGE_PASSWORD',
      entity: 'User',
      entityId: userId,
      user: userId,
      userRole: req.user.role,
      description: 'Password changed successfully',
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'HIGH'
    });
    
    return res.json({ message: 'Password changed successfully' });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const userId = req.user.sub;
    const updates = req.body;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    // Get user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Store old values for audit log
    const oldValues = {
      name: user.name,
      phoneNumber: user.phoneNumber,
      address: user.address
    };
    
    // Update allowed fields
    if (updates.name) user.name = updates.name.trim();
    if (updates.phoneNumber) user.phoneNumber = updates.phoneNumber;
    if (updates.address) user.address = updates.address;
    
    await user.save();
    
    // Log profile update
    await AuditLog.logAction({
      action: 'UPDATE',
      entity: 'User',
      entityId: userId,
      user: userId,
      userRole: req.user.role,
      description: 'Profile updated',
      oldValues,
      newValues: {
        name: user.name,
        phoneNumber: user.phoneNumber,
        address: user.address
      },
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'LOW'
    });
    
    return res.json({
      id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      phoneNumber: user.phoneNumber,
      address: user.address
    });
  } catch (err) {
    next(err);
  }
}

export async function getCurrentUser(req, res, next) {
  try {
    // User ID comes from auth middleware
    const userId = req.user.sub;
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Get profile data based on role
    let profileData = {};
    
    if (user.role === 'student') {
      const student = await Student.findOne({ user: userId })
        .populate('department', 'name code')
        .populate('academicYear', 'year')
        .populate('semester', 'name number');
      
      if (student) {
        profileData = {
          studentId: student._id,
          rollNumber: student.rollNumber,
          className: student.className,
          section: student.section,
          department: student.department,
          academicYear: student.academicYear,
          semester: student.semester,
          cgpa: student.cgpa,
          sgpa: student.sgpa,
          attendance: student.attendance,
          status: student.status
        };
      }
    } else if (user.role === 'teacher') {
      const teacher = await Teacher.findOne({ user: userId })
        .populate('department', 'name code')
        .populate('subjects', 'name code')
        .populate('classes.academicYear', 'year')
        .populate('classes.semester', 'name number');
      
      if (teacher) {
        profileData = {
          teacherId: teacher._id,
          employeeId: teacher.employeeId,
          department: teacher.department,
          designation: teacher.designation,
          qualification: teacher.qualification,
          specialization: teacher.specialization,
          experience: teacher.experience,
          subjects: teacher.subjects,
          classes: teacher.classes,
          permissions: teacher.permissions,
          status: teacher.status
        };
      }
    }
    
    return res.json({
      id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      isActive: user.isActive,
      lastLogin: user.lastLogin,
      phoneNumber: user.phoneNumber,
      address: user.address,
      profilePicture: user.profilePicture,
      ...profileData
    });
  } catch (err) {
    next(err);
  }
}



