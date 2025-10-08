import mongoose from 'mongoose';

export async function connectToDatabase(mongodbUri) {
  if (!mongodbUri) {
    // Allow server to run without DB for now (e.g., before credentials provided)
    // eslint-disable-next-line no-console
    console.warn('Skipping MongoDB connection: MONGODB_URI not provided');
    return;
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(mongodbUri, {
    serverSelectionTimeoutMS: 10000,
  });

  // eslint-disable-next-line no-console
  console.log('Connected to MongoDB');

  mongoose.connection.on('error', (err) => {
    // eslint-disable-next-line no-console
    console.error('MongoDB connection error:', err);
  });
}


