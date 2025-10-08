import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { Student } from '../models/Student.js';
import { Teacher } from '../models/Teacher.js';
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
    let { email, password, role, name } = req.body;
    
    // Validate required fields
    if (!email || !password || !role || !name) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    
    // Normalize email
    email = normalizeEmail(email);
    name = name.trim();
    
    // Validate role - only student and teacher roles allowed for registration
    if (!['student', 'teacher'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role. Only student and teacher roles are allowed.' });
    }
    
    // Validate password
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      return res.status(400).json({ message: passwordValidation.message });
    }
    
    // Check for existing user
    const existing = await User.findOne({ email }).session(session);
    if (existing) {
      return res.status(409).json({ message: 'Email already registered' });
    }
    
    // Hash password with higher cost factor for security
    const passwordHash = await bcrypt.hash(password, BCRYPT_COST_FACTOR);
    
    // Create user
    const user = await User.create([{ 
      email, 
      passwordHash, 
      role, 
      name 
    }], { session });
    
    // Create role-specific profile
    if (role === 'student') {
      const { rollNumber, className, section } = req.body;
      
      if (!rollNumber || !className) {
        await session.abortTransaction();
        return res.status(400).json({ message: 'Student registration requires roll number and class' });
      }
      
      // Check if roll number already exists
      const existingStudent = await Student.findOne({ rollNumber }).session(session);
      if (existingStudent) {
        await session.abortTransaction();
        return res.status(409).json({ message: 'Roll number already registered' });
      }
      
      await Student.create([{
        user: user[0]._id,
        rollNumber,
        className,
        section: section || ''
      }], { session });
    } else if (role === 'teacher') {
      const { employeeId, subjects = [], classes = [] } = req.body;
      
      if (!employeeId) {
        await session.abortTransaction();
        return res.status(400).json({ message: 'Teacher registration requires employee ID' });
      }
      
      // Check if employee ID already exists
      const existingTeacher = await Teacher.findOne({ employeeId }).session(session);
      if (existingTeacher) {
        await session.abortTransaction();
        return res.status(409).json({ message: 'Employee ID already registered' });
      }
      
      await Teacher.create([{
        user: user[0]._id,
        employeeId,
        subjects,
        classes
      }], { session });
    }
    
    await session.commitTransaction();
    
    return res.status(201).json({ 
      id: user[0]._id, 
      email: user[0].email, 
      role: user[0].role, 
      name: user[0].name 
    });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    
    // Normalize email
    const normalizedEmail = normalizeEmail(email);
    
    // Find user and implement rate limiting (would be added in production)
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });
    
    // Verify password with timing-attack safe comparison
    const ok = await user.verifyPassword(password);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

    // Generate JWT with role and user ID
    const token = jwt.sign(
      { 
        sub: user._id, 
        role: user.role,
        email: user.email
      }, 
      JWT_SECRET, 
      { expiresIn: JWT_EXPIRES_IN }
    );
    
    // Generate refresh token (for production use)
    const refreshToken = jwt.sign(
      { sub: user._id },
      JWT_SECRET,
      { expiresIn: REFRESH_TOKEN_EXPIRES_IN }
    );
    
    // In production, store refresh token in database with user ID
    
    // Return user data with token
    return res.json({ 
      token, 
      refreshToken,
      user: { 
        id: user._id, 
        email: user.email, 
        role: user.role, 
        name: user.name 
      } 
    });
  } catch (err) {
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
      const student = await Student.findOne({ user: userId });
      if (student) {
        profileData = {
          studentId: student._id,
          rollNumber: student.rollNumber,
          className: student.className,
          section: student.section
        };
      }
    } else if (user.role === 'teacher') {
      const teacher = await Teacher.findOne({ user: userId });
      if (teacher) {
        profileData = {
          teacherId: teacher._id,
          employeeId: teacher.employeeId,
          subjects: teacher.subjects,
          classes: teacher.classes
        };
      }
    }
    
    return res.json({
      id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      ...profileData
    });
  } catch (err) {
    next(err);
  }
}



