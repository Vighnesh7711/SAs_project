import mongoose from 'mongoose';
import { Student } from '../models/Student.js';
import { User } from '../models/User.js';

/**
 * Link an existing student profile to a user account
 */
export async function linkStudentProfile(req, res, next) {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const { rollNumber } = req.body;
    const userId = req.user.sub;
    
    if (!rollNumber) {
      return res.status(400).json({ 
        message: 'Roll number is required',
        code: 'MISSING_ROLL_NUMBER'
      });
    }
    
    // Check if user exists and is a student
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ 
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }
    
    if (user.role !== 'student') {
      return res.status(403).json({ 
        message: 'Only student accounts can link to student profiles',
        code: 'INVALID_ROLE'
      });
    }
    
    if (user.profileId) {
      return res.status(409).json({ 
        message: 'User already has a linked profile',
        code: 'PROFILE_ALREADY_LINKED'
      });
    }
    
    // Find the student profile
    const studentProfile = await Student.findOne({ rollNumber });
    if (!studentProfile) {
      return res.status(404).json({ 
        message: 'Student profile not found',
        code: 'PROFILE_NOT_FOUND'
      });
    }
    
    // Check if profile is already linked
    if (studentProfile.userId) {
      return res.status(409).json({ 
        message: 'This student profile is already linked to another account',
        code: 'PROFILE_ALREADY_CLAIMED'
      });
    }
    
    // Link the profile
    studentProfile.userId = userId;
    await studentProfile.save({ session });
    
    // Update user with profile reference
    user.profileId = studentProfile._id;
    await user.save({ session });
    
    await session.commitTransaction();
    
    return res.status(200).json({
      message: 'Student profile linked successfully',
      profile: {
        id: studentProfile._id,
        rollNumber: studentProfile.rollNumber,
        name: studentProfile.name,
        class: studentProfile.class
      }
    });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
}

/**
 * Get the current user's profile
 */
export async function getProfile(req, res, next) {
  try {
    const userId = req.user.sub;
    const user = await User.findById(userId);
    
    if (!user) {
      return res.status(404).json({ 
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }
    
    if (!user.profileId) {
      return res.status(404).json({ 
        message: 'No profile linked to this account',
        code: 'NO_PROFILE_LINKED'
      });
    }
    
    let profile;
    if (user.role === 'student') {
      profile = await Student.findById(user.profileId);
    } else {
      return res.status(400).json({ 
        message: 'Profile type not supported',
        code: 'UNSUPPORTED_PROFILE_TYPE'
      });
    }
    
    if (!profile) {
      return res.status(404).json({ 
        message: 'Profile not found',
        code: 'PROFILE_NOT_FOUND'
      });
    }
    
    return res.status(200).json({ profile });
  } catch (err) {
    next(err);
  }
}