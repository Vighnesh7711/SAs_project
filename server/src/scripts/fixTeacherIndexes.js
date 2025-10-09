import mongoose from 'mongoose';
import dotenv from 'dotenv';

// Load environment from project root .env (same convention as other scripts)
dotenv.config();

async function fixIndexes() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI || process.env.DATABASE_URL;
  if (!uri) {
    console.error('No MongoDB URI found in environment. Set MONGODB_URI and retry.');
    process.exit(1);
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    console.log('Connected to MongoDB');

    const coll = mongoose.connection.db.collection('teachers');

    // List indexes and check for teacherId_1
    const indexes = await coll.indexes();
    const hasTeacherIdIndex = indexes.some(i => {
      // index name may be 'teacherId_1' or created with key { teacherId: 1 }
      if (i.name === 'teacherId_1') return true;
      return i.key && i.key.teacherId === 1;
    });

    if (!hasTeacherIdIndex) {
      console.log('No teacherId index found. Nothing to do.');
    } else {
      // Attempt to drop by name first
      try {
        console.log('Dropping index teacherId_1...');
        await coll.dropIndex('teacherId_1');
        console.log('Dropped teacherId_1 index');
      } catch (err) {
        // If dropping by name failed, try to find the exact index name from list and drop it
        const idx = indexes.find(i => i.key && i.key.teacherId === 1);
        if (idx && idx.name) {
          console.log('Dropping index by discovered name:', idx.name);
          await coll.dropIndex(idx.name);
          console.log('Dropped', idx.name);
        } else {
          console.warn('Found teacherId key in indexes but could not resolve a name to drop. Indexes:', indexes);
        }
      }
    }

    await mongoose.connection.close();
    console.log('Done. Connection closed.');
    process.exit(0);
  } catch (error) {
    console.error('Error while fixing indexes:', error);
    try { await mongoose.connection.close(); } catch (e) {}
    process.exit(1);
  }
}

fixIndexes();
