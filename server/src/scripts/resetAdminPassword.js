import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

// Ensure working dir .env is loaded like other scripts
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: `${__dirname}/../../.env` });

import { User } from '../models/User.js';

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@srms.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@123456';
const ADMIN_NAME = process.env.ADMIN_NAME || 'System Administrator';

async function reset() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI || process.env.DATABASE_URL;
  if (!uri) {
    console.error('No MongoDB URI found in environment. Set MONGODB_URI and retry.');
    process.exit(1);
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    console.log('Connected to MongoDB');

    // Hash the password with a safe default cost
    const saltRounds = parseInt(process.env.BCRYPT_COST || '12', 10);
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, saltRounds);

    // Upsert the admin user (create if missing, update password if exists)
    const result = await User.findOneAndUpdate(
      { email: ADMIN_EMAIL.toLowerCase().trim() },
      { 
        $set: {
          passwordHash,
          role: 'admin',
          name: ADMIN_NAME,
          email: ADMIN_EMAIL.toLowerCase().trim()
        }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    console.log('Admin user ensured/updated:', {
      id: result._id.toString(),
      email: result.email,
      name: result.name,
      role: result.role
    });

    await mongoose.connection.close();
    console.log('Done. Connection closed.');
    process.exit(0);
  } catch (err) {
    console.error('Error resetting admin password:', err);
    try { await mongoose.connection.close(); } catch (e) {}
    process.exit(1);
  }
}

reset();
