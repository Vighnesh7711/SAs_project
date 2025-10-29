import { loadConfig } from '../lib/config.js';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';
import path from 'path';

async function main() {
  const config = loadConfig();
  const uri = config.mongodbUri;
  if (!uri) {
    console.error('No MONGODB_URI found in config or .env');
    process.exit(2);
  }

  try {
    // Connect using the connection string. Avoid forcing dbName to 'admin' so the
    // connection uses the default database from the connection string and the
    // provided user credentials.
    await mongoose.connect(uri);
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err.message || err);
    process.exit(3);
  }

  // Load Student model dynamically
  const Student = (await import('../models/Student.js')).Student;

  try {
    const count = await Student.countDocuments();
    console.log('Student documents count:', count);
  } catch (err) {
    console.error('Error counting students:', err.message || err);
  } finally {
    await mongoose.disconnect();
  }
}

main();
