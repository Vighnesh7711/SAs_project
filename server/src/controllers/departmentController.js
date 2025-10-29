import mongoose from 'mongoose';
import { Department } from '../models/Department.js';
import { Teacher } from '../models/Teacher.js';
import { Student } from '../models/Student.js';
import { Subject } from '../models/Subject.js';
import { AuditLog } from '../models/AuditLog.js';

// Create department (Admin only)
export async function createDepartment(req, res, next) {
  try {
    const {
      name, code, description, headOfDepartment, location,
      contactInfo, programs, facilities
    } = req.body;
    
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    // Validate required fields
    if (!name || !code) {
      return res.status(400).json({ 
        message: 'Missing required fields: name, code' 
      });
    }
    
    // Check if department already exists
    const existingDepartment = await Department.findOne({ 
      $or: [{ name }, { code }] 
    });
    
    if (existingDepartment) {
      return res.status(409).json({ 
        message: 'Department with this name or code already exists' 
      });
    }
    
    // Create department
    const department = await Department.create({
      name,
      code,
      description,
      headOfDepartment,
      location,
      contactInfo,
      programs,
      facilities
    });
    
    // Log the action
    await AuditLog.logAction({
      action: 'CREATE',
      entity: 'Department',
      entityId: department._id,
      user: req.user.sub,
      userRole: req.user.role,
      description: `Created department: ${name}`,
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'LOW'
    });
    
    return res.status(201).json({
      id: department._id,
      name: department.name,
      code: department.code,
      description: department.description
    });
  } catch (err) {
    next(err);
  }
}

// Get all departments
export async function listDepartments(req, res, next) {
  try {
    const { page = 1, limit = 10, search, status, sortBy = 'name', sortOrder = 'asc' } = req.query;
    
    // Build filter query
    const filter = {};
    
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { code: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (status) filter.status = status;
    
    // Build sort query
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Get departments with pagination
    const departments = await Department.find(filter)
      .populate('headOfDepartment', 'user')
      .populate('headOfDepartment.user', 'name')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));
    
    // Get total count for pagination
    const total = await Department.countDocuments(filter);
    
    return res.json({
      departments,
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

// Get department by ID
export async function getDepartment(req, res, next) {
  try {
    const department = await Department.findById(req.params.id)
      .populate('headOfDepartment', 'user')
      .populate('headOfDepartment.user', 'name');
    
    if (!department) {
      return res.status(404).json({ message: 'Department not found' });
    }
    
    // Get statistics
    const teachersCount = await department.getTeachersCount();
    const studentsCount = await department.getStudentsCount();
    const subjectsCount = await department.getSubjectsCount();
    
    return res.json({
      ...department.toObject(),
      statistics: {
        teachersCount,
        studentsCount,
        subjectsCount
      }
    });
  } catch (err) {
    next(err);
  }
}

// Update department
export async function updateDepartment(req, res, next) {
  try {
    const departmentId = req.params.id;
    const updates = req.body;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    const department = await Department.findById(departmentId);
    if (!department) {
      return res.status(404).json({ message: 'Department not found' });
    }
    
    // Store old values for audit log
    const oldValues = {
      name: department.name,
      code: department.code,
      description: department.description,
      headOfDepartment: department.headOfDepartment,
      status: department.status
    };
    
    // Update fields
    if (updates.name) department.name = updates.name;
    if (updates.code) department.code = updates.code;
    if (updates.description) department.description = updates.description;
    if (updates.headOfDepartment) department.headOfDepartment = updates.headOfDepartment;
    if (updates.location) department.location = updates.location;
    if (updates.contactInfo) department.contactInfo = { ...department.contactInfo, ...updates.contactInfo };
    if (updates.programs) department.programs = updates.programs;
    if (updates.facilities) department.facilities = updates.facilities;
    if (updates.status) department.status = updates.status;
    if (updates.remarks) department.remarks = updates.remarks;
    
    await department.save();
    
    // Log the update
    await AuditLog.logAction({
      action: 'UPDATE',
      entity: 'Department',
      entityId: departmentId,
      user: req.user.sub,
      userRole: req.user.role,
      description: `Updated department: ${department.name}`,
      oldValues,
      newValues: {
        name: department.name,
        code: department.code,
        description: department.description,
        headOfDepartment: department.headOfDepartment,
        status: department.status
      },
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'LOW'
    });
    
    return res.json({
      message: 'Department updated successfully',
      department: {
        id: department._id,
        name: department.name,
        code: department.code,
        status: department.status
      }
    });
  } catch (err) {
    next(err);
  }
}

// Delete department (soft delete)
export async function deleteDepartment(req, res, next) {
  try {
    const departmentId = req.params.id;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || '';
    
    const department = await Department.findById(departmentId);
    if (!department) {
      return res.status(404).json({ message: 'Department not found' });
    }
    
    // Check if department has active teachers or students
    const activeTeachers = await Teacher.countDocuments({ 
      department: departmentId, 
      isActive: true 
    });
    const activeStudents = await Student.countDocuments({ 
      department: departmentId, 
      isActive: true 
    });
    
    if (activeTeachers > 0 || activeStudents > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete department with active teachers or students' 
      });
    }
    
    // Soft delete
    department.isActive = false;
    department.status = 'Inactive';
    await department.save();
    
    // Log the deletion
    await AuditLog.logAction({
      action: 'DELETE',
      entity: 'Department',
      entityId: departmentId,
      user: req.user.sub,
      userRole: req.user.role,
      description: `Deleted department: ${department.name}`,
      ipAddress: clientIP,
      userAgent,
      status: 'SUCCESS',
      severity: 'HIGH'
    });
    
    return res.json({ message: 'Department deleted successfully' });
  } catch (err) {
    next(err);
  }
}

// Get department analytics
export async function getDepartmentAnalytics(req, res, next) {
  try {
    const departmentId = req.params.id;
    
    const department = await Department.findById(departmentId);
    if (!department) {
      return res.status(404).json({ message: 'Department not found' });
    }
    
    // Get teachers by designation
    const teachersByDesignation = await Teacher.aggregate([
      { $match: { department: department._id, isActive: true } },
      { $group: { _id: '$designation', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    
    // Get students by class
    const studentsByClass = await Student.aggregate([
      { $match: { department: department._id, isActive: true } },
      { $group: { _id: '$className', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    
    // Get subjects by semester
    const subjectsBySemester = await Subject.aggregate([
      { $match: { department: department._id, isActive: true } },
      { $lookup: { from: 'semesters', localField: 'semester', foreignField: '_id', as: 'semester' } },
      { $unwind: '$semester' },
      { $group: { _id: '$semester.name', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    
    // Get recent activity (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentTeachers = await Teacher.countDocuments({
      department: department._id,
      createdAt: { $gte: thirtyDaysAgo }
    });
    
    const recentStudents = await Student.countDocuments({
      department: department._id,
      createdAt: { $gte: thirtyDaysAgo }
    });
    
    return res.json({
      department: {
        id: department._id,
        name: department.name,
        code: department.code,
        status: department.status
      },
      analytics: {
        teachersByDesignation,
        studentsByClass,
        subjectsBySemester,
        recentActivity: {
          newTeachers: recentTeachers,
          newStudents: recentStudents,
          period: 'Last 30 days'
        }
      }
    });
  } catch (err) {
    next(err);
  }
}


