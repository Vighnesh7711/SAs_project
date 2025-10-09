import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { loadConfig } from './lib/config.js';
import { connectToDatabase } from './lib/mongoose.js';
import { healthRouter } from './routes/health.js';
import { authRouter } from './routes/auth.js';
import { studentsRouter } from './routes/students.js';
import { resultsRouter } from './routes/results.js';
import { subjectsRouter } from './routes/subjects.js';
import { teachersRouter } from './routes/teachers.js';
import { profilesRouter } from './routes/profiles.js';

async function bootstrap() {
  const config = loadConfig();

  await connectToDatabase(config.mongodbUri);

  const app = express();

  // Security and standard middleware
  app.use(helmet());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Logging
  if (config.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  // CORS
  const allowedOrigins = new Set(
    (config.allowedOrigins || '').split(',').map((s) => s.trim()).filter(Boolean)
  );
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true); // allow non-browser clients
        if (allowedOrigins.size === 0 || allowedOrigins.has(origin)) {
          return callback(null, true);
        }
        return callback(new Error('CORS not allowed from origin: ' + origin));
      },
      credentials: true,
    })
  );

  // Routes
  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/students', studentsRouter);
  app.use('/api/results', resultsRouter);
  app.use('/api/subjects', subjectsRouter);
  app.use('/api/teachers', teachersRouter);
  app.use('/api/profiles', profilesRouter);

  // Not found handler
  app.use((req, res) => {
    res.status(404).json({ message: 'Not Found' });
  });

  // Error handler
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error('Server error:', err);
    const status = err.status || 500;
    const message = err.message || 'Internal Server Error';
    
    // Send a structured error response
    res.status(status).json({ 
      message,
      status,
      timestamp: new Date().toISOString()
    });
  });

  app.listen(config.port, () => {
    // eslint-disable-next-line no-console
    console.log(`Server listening on http://localhost:${config.port}`);
  });
}

bootstrap().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Failed to start server:', err);
  process.exit(1);
});


