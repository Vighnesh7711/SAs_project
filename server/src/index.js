import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import compression from 'compression';
import mongoSanitize from 'express-mongo-sanitize';
import { loadConfig } from './lib/config.js';
import { connectToDatabase } from './lib/mongoose.js';
import { 
  generalLimiter, 
  authLimiter, 
  apiLimiter,
  roleBasedLimiter 
} from './middlewares/rateLimiting.js';
import { 
  securityHeaders, 
  sanitizeRequest, 
  sqlInjectionProtection,
  noSqlInjectionProtection,
  requestLogger,
  errorHandler,
  notFoundHandler
} from './middlewares/security.js';
import { healthRouter } from './routes/health.js';
import { authRouter } from './routes/auth.js';
import { studentsRouter } from './routes/students.js';
import { teachersRouter } from './routes/teachers.js';
import { resultsRouter } from './routes/results.js';
import { subjectsRouter } from './routes/subjects.js';
<<<<<<< HEAD
import { departmentsRouter } from './routes/departments.js';
import { academicRouter } from './routes/academic.js';
import { notificationsRouter } from './routes/notifications.js';
import { auditRouter } from './routes/audit.js';
=======
import { teachersRouter } from './routes/teachers.js';
>>>>>>> 51d91c04372a1fce309bd38cfea4ecf51ee3cb10
import { profilesRouter } from './routes/profiles.js';

async function bootstrap() {
  const config = loadConfig();

  await connectToDatabase(config.mongodbUri);

  const app = express();

  // Trust proxy for accurate IP addresses
  app.set('trust proxy', 1);

  // Security middleware
  app.use(securityHeaders);
  app.use(compression());
  app.use(mongoSanitize());
  
  // Request parsing and sanitization
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(sanitizeRequest);
  
  // Injection protection
  app.use(sqlInjectionProtection);
  app.use(noSqlInjectionProtection);

  // Logging
  if (config.nodeEnv !== 'test') {
    app.use(morgan('combined'));
    app.use(requestLogger);
  }

  // CORS
  const allowedOrigins = new Set(
    (config.allowedOrigins || '').split(',').map((s) => s.trim()).filter(Boolean)
  );
  // During local development, ensure common dev origins are allowed (Vite default ports)
  if (config.nodeEnv === 'development') {
    allowedOrigins.add('http://localhost:5173');
    allowedOrigins.add('http://localhost:5174');
  }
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

  // Rate limiting
  app.use(generalLimiter);
  
  // Routes with specific rate limiting
  app.use('/api/auth', authLimiter);
  app.use('/api', apiLimiter);
  
  // Apply role-based rate limiting to protected routes
  app.use('/api/students', roleBasedLimiter);
  app.use('/api/teachers', roleBasedLimiter);
  app.use('/api/results', roleBasedLimiter);
  app.use('/api/subjects', roleBasedLimiter);
  app.use('/api/departments', roleBasedLimiter);
  app.use('/api/academic', roleBasedLimiter);
  app.use('/api/notifications', roleBasedLimiter);
  app.use('/api/audit', roleBasedLimiter);
  app.use('/api/profiles', roleBasedLimiter);

  // Routes
  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/students', studentsRouter);
  app.use('/api/teachers', teachersRouter);
  app.use('/api/results', resultsRouter);
  app.use('/api/subjects', subjectsRouter);
<<<<<<< HEAD
  app.use('/api/departments', departmentsRouter);
  app.use('/api/academic', academicRouter);
  app.use('/api/notifications', notificationsRouter);
  app.use('/api/audit', auditRouter);
=======
  app.use('/api/teachers', teachersRouter);
>>>>>>> 51d91c04372a1fce309bd38cfea4ecf51ee3cb10
  app.use('/api/profiles', profilesRouter);

  // Error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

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


