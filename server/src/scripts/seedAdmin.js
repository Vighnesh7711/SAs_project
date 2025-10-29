import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import path from 'path';

// Setup ES module paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load models - adjust paths as needed
import { User } from '../models/User.js';
<<<<<<< HEAD
=======
let AdminModel = null;
try {
  const mod = await import('../models/Admin.js');
  AdminModel = mod.default || mod.Admin || null;
} catch {}
>>>>>>> 51d91c04372a1fce309bd38cfea4ecf51ee3cb10

// Initialize dotenv
dotenv.config();

// Admin credentials
const adminCredentials = {
  name: 'System Administrator',
  email: 'admin@srms.com',
  password: 'Admin@123456',
  role: 'admin'
};

async function seedAdmin() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: adminCredentials.email });
    
    if (existingAdmin) {
      console.log('Admin user already exists');
      await mongoose.connection.close();
      return;
    }

    // Hash password
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(adminCredentials.password, salt);

    // Create admin user
    const adminUser = new User({
      name: adminCredentials.name,
      email: adminCredentials.email,
      passwordHash: hashedPassword,
<<<<<<< HEAD
      role: adminCredentials.role,
      isActive: true,
      isEmailVerified: true
=======
      role: adminCredentials.role
>>>>>>> 51d91c04372a1fce309bd38cfea4ecf51ee3cb10
    });

    // Save admin user
    const savedUser = await adminUser.save();

<<<<<<< HEAD
=======
    // Optionally create admin profile if model exists
    if (AdminModel) {
      const adminProfile = new AdminModel({ userId: savedUser._id });
      await adminProfile.save();
    }

>>>>>>> 51d91c04372a1fce309bd38cfea4ecf51ee3cb10
    console.log('Admin user created successfully');
    console.log('Email:', adminCredentials.email);
    console.log('Password:', adminCredentials.password);
    console.log('User ID:', savedUser._id);

    // Close MongoDB connection
    await mongoose.connection.close();
    console.log('MongoDB connection closed');

  } catch (error) {
    console.error('Error seeding admin user:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

// Run the seed function
seedAdmin();

// Export for potential import elsewhere
export default seedAdmin;