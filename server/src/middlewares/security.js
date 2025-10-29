import helmet from 'helmet';

// Enhanced security headers
export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
});

// Request sanitization middleware
export const sanitizeRequest = (req, res, next) => {
  // Remove any potential XSS attempts
  const sanitizeObject = (obj) => {
    if (typeof obj === 'string') {
      return obj
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/<[^>]*>/g, '')
        .trim();
    }
    if (Array.isArray(obj)) {
      return obj.map(sanitizeObject);
    }
    if (obj && typeof obj === 'object') {
      const sanitized = {};
      for (const key in obj) {
        sanitized[key] = sanitizeObject(obj[key]);
      }
      return sanitized;
    }
    return obj;
  };

  if (req.body) {
    req.body = sanitizeObject(req.body);
  }
  if (req.query) {
    req.query = sanitizeObject(req.query);
  }
  if (req.params) {
    req.params = sanitizeObject(req.params);
  }

  next();
};

// IP whitelist middleware (for admin endpoints)
export const ipWhitelist = (allowedIPs) => {
  return (req, res, next) => {
    const clientIP = req.ip || req.connection.remoteAddress || req.socket.remoteAddress;
    
    if (allowedIPs.length > 0 && !allowedIPs.includes(clientIP)) {
      return res.status(403).json({
        message: 'Access denied from this IP address',
        code: 'IP_NOT_ALLOWED'
      });
    }
    
    next();
  };
};

// Request size limiter
export const requestSizeLimiter = (maxSize) => {
  return (req, res, next) => {
    const contentLength = parseInt(req.get('content-length') || '0');
    const maxBytes = parseSize(maxSize);
    
    if (contentLength > maxBytes) {
      return res.status(413).json({
        message: `Request size exceeds maximum allowed size of ${maxSize}`,
        code: 'REQUEST_TOO_LARGE'
      });
    }
    
    next();
  };
};

// Parse size string to bytes
function parseSize(size) {
  const units = {
    'b': 1,
    'kb': 1024,
    'mb': 1024 * 1024,
    'gb': 1024 * 1024 * 1024
  };
  
  const match = size.toLowerCase().match(/^(\d+(?:\.\d+)?)\s*(b|kb|mb|gb)?$/);
  if (!match) return 0;
  
  const value = parseFloat(match[1]);
  const unit = match[2] || 'b';
  
  return value * (units[unit] || 1);
}

// SQL injection protection middleware
export const sqlInjectionProtection = (req, res, next) => {
  const sqlPatterns = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/gi,
    /(\b(OR|AND)\s+\d+\s*=\s*\d+)/gi,
    /(\b(OR|AND)\s+['"]\s*=\s*['"])/gi,
    /(\b(OR|AND)\s+['"]\s*LIKE\s*['"])/gi,
    /(\bUNION\s+SELECT)/gi,
    /(\bDROP\s+TABLE)/gi,
    /(\bDELETE\s+FROM)/gi,
    /(\bINSERT\s+INTO)/gi,
    /(\bUPDATE\s+SET)/gi,
    /(\bALTER\s+TABLE)/gi,
    /(\bCREATE\s+TABLE)/gi,
    /(\bEXEC\s*\()/gi,
    /(\bSCRIPT\s*\()/gi
  ];
  
  const checkForSQLInjection = (obj) => {
    if (typeof obj === 'string') {
      return sqlPatterns.some(pattern => pattern.test(obj));
    }
    if (Array.isArray(obj)) {
      return obj.some(checkForSQLInjection);
    }
    if (obj && typeof obj === 'object') {
      return Object.values(obj).some(checkForSQLInjection);
    }
    return false;
  };
  
  if (checkForSQLInjection(req.body) || checkForSQLInjection(req.query) || checkForSQLInjection(req.params)) {
    return res.status(400).json({
      message: 'Invalid request detected',
      code: 'INVALID_REQUEST'
    });
  }
  
  next();
};

// NoSQL injection protection middleware
export const noSqlInjectionProtection = (req, res, next) => {
  const noSqlPatterns = [
    /\$where/gi,
    /\$ne/gi,
    /\$gt/gi,
    /\$gte/gi,
    /\$lt/gi,
    /\$lte/gi,
    /\$in/gi,
    /\$nin/gi,
    /\$exists/gi,
    /\$regex/gi,
    /\$or/gi,
    /\$and/gi,
    /\$not/gi,
    /\$nor/gi,
    /\$all/gi,
    /\$elemMatch/gi,
    /\$size/gi,
    /\$type/gi,
    /\$mod/gi,
    /\$text/gi,
    /\$geoWithin/gi,
    /\$geoIntersects/gi,
    /\$near/gi,
    /\$nearSphere/gi,
    /\$center/gi,
    /\$centerSphere/gi,
    /\$box/gi,
    /\$polygon/gi,
    /\$geometry/gi,
    /\$maxDistance/gi,
    /\$minDistance/gi,
    /\$slice/gi,
    /\$sort/gi,
    /\$limit/gi,
    /\$skip/gi,
    /\$project/gi,
    /\$match/gi,
    /\$group/gi,
    /\$unwind/gi,
    /\$lookup/gi,
    /\$out/gi,
    /\$redact/gi,
    /\$addFields/gi,
    /\$count/gi,
    /\$facet/gi,
    /\$bucket/gi,
    /\$bucketAuto/gi,
    /\$graphLookup/gi,
    /\$indexStats/gi,
    /\$listSessions/gi,
    /\$listLocalSessions/gi,
    /\$merge/gi,
    /\$planCacheStats/gi,
    /\$replaceRoot/gi,
    /\$replaceWith/gi,
    /\$sample/gi,
    /\$set/gi,
    /\$unset/gi,
    /\$inc/gi,
    /\$mul/gi,
    /\$rename/gi,
    /\$min/gi,
    /\$max/gi,
    /\$currentDate/gi,
    /\$addToSet/gi,
    /\$pop/gi,
    /\$pull/gi,
    /\$push/gi,
    /\$pullAll/gi,
    /\$bit/gi,
    /\$isolated/gi,
    /\$atomic/gi
  ];
  
  const checkForNoSQLInjection = (obj) => {
    if (typeof obj === 'string') {
      return noSqlPatterns.some(pattern => pattern.test(obj));
    }
    if (Array.isArray(obj)) {
      return obj.some(checkForNoSQLInjection);
    }
    if (obj && typeof obj === 'object') {
      return Object.values(obj).some(checkForNoSQLInjection);
    }
    return false;
  };
  
  if (checkForNoSQLInjection(req.body) || checkForNoSQLInjection(req.query) || checkForNoSQLInjection(req.params)) {
    return res.status(400).json({
      message: 'Invalid request detected',
      code: 'INVALID_REQUEST'
    });
  }
  
  next();
};

// CSRF protection middleware
export const csrfProtection = (req, res, next) => {
  // Skip CSRF for GET requests
  if (req.method === 'GET') {
    return next();
  }
  
  // Check for CSRF token in headers
  const csrfToken = req.get('X-CSRF-Token') || req.get('X-XSRF-Token');
  
  if (!csrfToken) {
    return res.status(403).json({
      message: 'CSRF token missing',
      code: 'CSRF_TOKEN_MISSING'
    });
  }
  
  // In a real implementation, you would validate the CSRF token here
  // For now, we'll just check if it exists
  next();
};

// Request logging middleware
export const requestLogger = (req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const logData = {
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      timestamp: new Date().toISOString()
    };
    
    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.log(JSON.stringify(logData));
    }
    
    // In production, you would log to a file or external service
  });
  
  next();
};

// Error handling middleware
export const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);
  
  // Don't leak error details in production
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  res.status(500).json({
    message: isDevelopment ? err.message : 'Internal server error',
    code: 'INTERNAL_SERVER_ERROR',
    ...(isDevelopment && { stack: err.stack })
  });
};

// 404 handler
export const notFoundHandler = (req, res) => {
  res.status(404).json({
    message: 'Resource not found',
    code: 'NOT_FOUND',
    path: req.path
  });
};
