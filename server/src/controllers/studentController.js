import { Student } from '../models/Student.js';
import { User } from '../models/User.js';
import bcrypt from 'bcryptjs';

export async function createStudent(req, res, next) {
  try {
    const { email, password, name, rollNumber, className, section } = req.body;
    if (!email || !password || !name || !rollNumber || !className) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ message: 'Email already registered' });
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ email, passwordHash, role: 'student', name });
    const student = await Student.create({ user: user._id, rollNumber, className, section });
    return res.status(201).json({ id: student._id });
  } catch (err) {
    next(err);
  }
}

export async function listStudents(req, res, next) {
  try {
    const students = await Student.find().populate('user', 'email name');
    return res.json(students);
  } catch (err) {
    next(err);
  }
}

export async function getStudent(req, res, next) {
  try {
    const student = await Student.findById(req.params.id).populate('user', 'email name');
    if (!student) return res.status(404).json({ message: 'Not found' });
    return res.json(student);
  } catch (err) {
    next(err);
  }
}

export async function updateStudent(req, res, next) {
  try {
    const { name, className, section } = req.body;
    const student = await Student.findById(req.params.id).populate('user');
    if (!student) return res.status(404).json({ message: 'Not found' });
    if (name) student.user.name = name;
    if (className) student.className = className;
    if (section) student.section = section;
    await student.user.save();
    await student.save();
    return res.json({ message: 'Updated' });
  } catch (err) {
    next(err);
  }
}

export async function deleteStudent(req, res, next) {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ message: 'Not found' });
    await Student.deleteOne({ _id: student._id });
    return res.json({ message: 'Deleted' });
  } catch (err) {
    next(err);
  }
}



