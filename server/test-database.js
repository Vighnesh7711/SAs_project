import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from './src/models/User.js';
import { Student } from './src/models/Student.js';
import { Teacher } from './src/models/Teacher.js';
import { Department } from './src/models/Department.js';
import { AcademicYear } from './src/models/AcademicYear.js';
import { Semester } from './src/models/Semester.js';

// Test database connection and data storage
async function testDatabaseOperations() {
  try {
    console.log('🔗 Testing database connection...');
    
    // Connect to MongoDB (using default local connection)
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/srms_test';
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB');

    // Test 1: Create a department
    console.log('\n📁 Testing Department creation...');
    const department = await Department.create({
      name: 'Computer Science',
      code: 'CS',
      description: 'Computer Science Department',
      contactEmail: 'cs@university.edu',
      contactPhone: '+91-1234567890',
      isActive: true
    });
    console.log('✅ Department created:', department.name);

    // Test 2: Create an academic year
    console.log('\n📅 Testing Academic Year creation...');
    const currentYear = new Date().getFullYear();
    const academicYear = await AcademicYear.create({
      year: `${currentYear}-${currentYear + 1}`,
      startDate: new Date(currentYear, 0, 1),
      endDate: new Date(currentYear + 1, 11, 31),
      isActive: true,
      isCurrent: true
    });
    console.log('✅ Academic Year created:', academicYear.year);

    // Test 3: Create a semester
    console.log('\n📚 Testing Semester creation...');
    const semester = await Semester.create({
      name: 'Semester 1',
      number: 1,
      academicYear: academicYear._id,
      startDate: new Date(),
      endDate: new Date(Date.now() + 6 * 30 * 24 * 60 * 60 * 1000),
      isActive: true,
      isCurrent: true
    });
    console.log('✅ Semester created:', semester.name);

    // Test 4: Create a user (student)
    console.log('\n👤 Testing User creation...');
    const passwordHash = await bcrypt.hash('TestPassword123', 12);
    const user = await User.create({
      email: 'test.student@university.edu',
      passwordHash,
      role: 'student',
      name: 'Test Student',
      isActive: true,
      isEmailVerified: true
    });
    console.log('✅ User created:', user.email);

    // Test 5: Create a student profile
    console.log('\n🎓 Testing Student profile creation...');
    const student = await Student.create({
      user: user._id,
      rollNumber: 'CS2024001',
      className: 'B.Tech CSE',
      section: 'A',
      department: department._id,
      academicYear: academicYear._id,
      semester: semester._id,
      gender: 'Other',
      admissionDate: new Date(),
      isActive: true,
      status: 'Active'
    });
    console.log('✅ Student profile created:', student.rollNumber);

    // Test 6: Create a teacher user
    console.log('\n👨‍🏫 Testing Teacher creation...');
    const teacherPasswordHash = await bcrypt.hash('TeacherPassword123', 12);
    const teacherUser = await User.create({
      email: 'test.teacher@university.edu',
      passwordHash: teacherPasswordHash,
      role: 'teacher',
      name: 'Test Teacher',
      isActive: true,
      isEmailVerified: true
    });

    const teacher = await Teacher.create({
      user: teacherUser._id,
      employeeId: 'EMP001',
      department: department._id,
      designation: 'Assistant Professor',
      qualification: 'M.Tech Computer Science',
      specialization: ['Data Structures', 'Algorithms'],
      experience: 5,
      gender: 'Other',
      joiningDate: new Date(),
      isActive: true,
      status: 'Active'
    });
    console.log('✅ Teacher created:', teacher.employeeId);

    // Test 7: Verify password hashing works
    console.log('\n🔐 Testing password verification...');
    const isPasswordValid = await user.verifyPassword('TestPassword123');
    console.log('✅ Password verification:', isPasswordValid ? 'PASSED' : 'FAILED');

    // Test 8: Test queries
    console.log('\n🔍 Testing database queries...');
    const allStudents = await Student.find().populate('user department academicYear semester');
    const allTeachers = await Teacher.find().populate('user department');
    const allUsers = await User.find();
    
    console.log('✅ Found', allStudents.length, 'students');
    console.log('✅ Found', allTeachers.length, 'teachers');
    console.log('✅ Found', allUsers.length, 'users');

    // Clean up test data
    console.log('\n🧹 Cleaning up test data...');
    await Student.deleteMany({ rollNumber: 'CS2024001' });
    await Teacher.deleteMany({ employeeId: 'EMP001' });
    await User.deleteMany({ email: { $in: ['test.student@university.edu', 'test.teacher@university.edu'] } });
    await Department.deleteMany({ code: 'CS' });
    await AcademicYear.deleteMany({ year: `${currentYear}-${currentYear + 1}` });
    await Semester.deleteMany({ name: 'Semester 1' });
    console.log('✅ Test data cleaned up');

    console.log('\n🎉 All database operations completed successfully!');
    console.log('✅ Your database is ready to store data without errors.');

  } catch (error) {
    console.error('❌ Database test failed:', error.message);
    console.error('Stack trace:', error.stack);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }
}

// Run the test
testDatabaseOperations();
