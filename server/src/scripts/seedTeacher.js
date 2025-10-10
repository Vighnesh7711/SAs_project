import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

import { User } from '../models/User.js';
import { Teacher } from '../models/Teacher.js';

dotenv.config();

async function seedTeacher() {
  try {
    const {
      TEACHER_NAME = 'Test Teacher',
      TEACHER_EMAIL = 'teacher@srms.com',
      TEACHER_PASSWORD = 'Teacher@123456',
      TEACHER_EMPLOYEE_ID = 'EMP001',
    } = process.env;

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    let user = await User.findOne({ email: TEACHER_EMAIL });
    if (!user) {
      const passwordHash = await bcrypt.hash(TEACHER_PASSWORD, 10);
      user = await User.create({
        email: TEACHER_EMAIL,
        passwordHash,
        role: 'teacher',
        name: TEACHER_NAME,
      });
      console.log('Created teacher user');
    } else {
      console.log('Teacher user already exists');
    }

    let teacher = await Teacher.findOne({ user: user._id });
    if (!teacher) {
      teacher = await Teacher.create({
        user: user._id,
        employeeId: TEACHER_EMPLOYEE_ID,
        subjects: [],
        classes: [],
      });
      console.log('Created teacher profile');
    } else {
      console.log('Teacher profile already exists');
    }

    await mongoose.connection.close();
    console.log('MongoDB connection closed');
  } catch (err) {
    console.error('Error seeding teacher:', err);
    await mongoose.connection.close();
    process.exit(1);
  }
}

seedTeacher();

export default seedTeacher;


