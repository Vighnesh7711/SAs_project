import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  
  if (!token) {
    return res.status(401).json({ 
      message: 'Unauthorized', 
      code: 'AUTH_NO_TOKEN' 
    });
  }
  
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    
    // Add expiration check
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) {
      return res.status(401).json({ 
        message: 'Token expired', 
        code: 'AUTH_TOKEN_EXPIRED' 
      });
    }
    
    req.user = payload;
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ 
        message: 'Token expired', 
        code: 'AUTH_TOKEN_EXPIRED' 
      });
    } else if (err instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ 
        message: 'Invalid token', 
        code: 'AUTH_INVALID_TOKEN' 
      });
    }
    
    return res.status(401).json({ 
      message: 'Unauthorized', 
      code: 'AUTH_ERROR' 
    });
  }
}

export function requireRole(roles) {
  const allowed = Array.isArray(roles) ? roles : [roles];
  
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        message: 'Authentication required', 
        code: 'AUTH_REQUIRED' 
      });
    }
    
    if (!allowed.includes(req.user.role)) {
      return res.status(403).json({ 
        message: 'Access denied. Insufficient permissions.', 
        code: 'AUTH_INSUFFICIENT_ROLE' 
      });
    }
    
    next();
  };
}

export async function attachCurrentUser(req, res, next) {
  try {
    if (!req.user || !req.user.sub) {
      return next();
    }
    
    const user = await User.findById(req.user.sub).select('-passwordHash');
    
    if (!user) {
      return res.status(401).json({ 
        message: 'User not found', 
        code: 'AUTH_USER_NOT_FOUND' 
      });
    }
    
    req.currentUser = user;
    next();
  } catch (err) {
    next(err);
  }
}



