import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

export function loadConfig() {
  // Try default .env in current working directory
  const defaultResult = dotenv.config();

  // Also try loading .env relative to this file (e.g., when CWD differs)
  const thisFilePath = fileURLToPath(import.meta.url);
  const thisFileDir = path.dirname(thisFilePath);
  const projectRootEnvPath = path.resolve(thisFileDir, '../../.env');
  const explicitResult = dotenv.config({ path: projectRootEnvPath });

  const port = Number(process.env.PORT || 5000);
  const nodeEnv = process.env.NODE_ENV || 'development';
  // Support common alternate names to reduce setup friction
  const mongodbUriRaw =
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    process.env.DATABASE_URL ||
    '';
  const mongodbUri = (mongodbUriRaw || '').trim();
  const allowedOrigins = process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:5174';

  if (!mongodbUri) {
    // eslint-disable-next-line no-console
    console.warn('MONGODB_URI is not set. Set it in your .env before using database.');
    // eslint-disable-next-line no-console
    console.warn('Tried .env load results:', {
      defaultLoaded: Boolean(defaultResult && !defaultResult.error),
      explicitLoaded: Boolean(explicitResult && !explicitResult.error),
      explicitPath: projectRootEnvPath,
    });
  }

  return {
    port,
    nodeEnv,
    mongodbUri,
    allowedOrigins,
  };
}


