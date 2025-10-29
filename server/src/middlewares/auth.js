import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { AuditLog } from '../models/AuditLog.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const clientIP = req.ip || req.connection.remoteAddress;
  const userAgent = req.get('User-Agent') || '';
  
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
    
    // Check if token is a refresh token
    if (payload.type === 'refresh') {
      return res.status(401).json({ 
        message: 'Invalid token type', 
        code: 'AUTH_INVALID_TOKEN_TYPE' 
      });
    }
    
    req.user = payload;
    next();
  } catch (err) {
    // Log authentication failures
    AuditLog.logAction({
      action: 'READ',
      entity: 'User',
      entityId: null,
      user: null,
      userRole: 'anonymous',
      description: 'Authentication failure',
      ipAddress: clientIP,
      userAgent,
      status: 'FAILED',
      errorMessage: err.message,
      severity: 'MEDIUM'
    }).catch(() => {}); // Don't fail the request if logging fails
    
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
      // Log unauthorized access attempt
      AuditLog.logAction({
        action: 'READ',
        entity: 'User',
        entityId: req.user.sub,
        user: req.user.sub,
        userRole: req.user.role,
        description: `Unauthorized access attempt to ${req.path}`,
        ipAddress: req.ip || req.connection.remoteAddress,
        userAgent: req.get('User-Agent') || '',
        status: 'FAILED',
        errorMessage: 'Insufficient role permissions',
        severity: 'HIGH'
      }).catch(() => {});
      
      return res.status(403).json({ 
        message: 'Access denied. Insufficient permissions.', 
        code: 'AUTH_INSUFFICIENT_ROLE' 
      });
    }
    
    next();
  };
}

export function requireActiveUser(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ 
      message: 'Authentication required', 
      code: 'AUTH_REQUIRED' 
    });
  }
  
  // This middleware should be used after requireAuth and attachCurrentUser
  if (req.currentUser && !req.currentUser.isActive) {
    return res.status(403).json({ 
      message: 'Account is inactive. Please contact administrator.', 
      code: 'AUTH_ACCOUNT_INACTIVE' 
    });
  }
  
  next();
}

export function requirePermission(permission) {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ 
          message: 'Authentication required', 
          code: 'AUTH_REQUIRED' 
        });
      }
      
      // For admin, allow all permissions
      if (req.user.role === 'admin') {
        return next();
      }
      
      // For teachers, check specific permissions
      if (req.user.role === 'teacher') {
        const Teacher = (await import('../models/Teacher.js')).Teacher;
        const teacher = await Teacher.findOne({ user: req.user.sub });
        
        if (!teacher) {
          return res.status(403).json({ 
            message: 'Teacher profile not found', 
            code: 'AUTH_PROFILE_NOT_FOUND' 
          });
        }
        
        if (!teacher.permissions[permission]) {
          return res.status(403).json({ 
            message: `Permission '${permission}' required`, 
            code: 'AUTH_INSUFFICIENT_PERMISSION' 
          });
        }
      }
      
      // For students, most permissions are denied by default
      if (req.user.role === 'student') {
        return res.status(403).json({ 
          message: 'Students do not have administrative permissions', 
          code: 'AUTH_INSUFFICIENT_PERMISSION' 
        });
      }
      
      next();
    } catch (err) {
      next(err);
    }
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



