import { Router } from 'express';
import { AuditLog } from '../models/AuditLog.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

export const auditRouter = Router();

// All routes require authentication
auditRouter.use(requireAuth);

// Admin routes only
auditRouter.use(requireRole(['admin']));

// Get audit logs with filtering
auditRouter.get('/', async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 50,
      action,
      entity,
      userId,
      startDate,
      endDate,
      status,
      severity,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;
    
    // Build filter query
    const filter = {};
    
    if (action) filter.action = action;
    if (entity) filter.entity = entity;
    if (userId) filter.user = userId;
    if (status) filter.status = status;
    if (severity) filter.severity = severity;
    
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }
    
    // Build sort query
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Get audit logs with pagination
    const auditLogs = await AuditLog.find(filter)
      .populate('user', 'name email role')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));
    
    // Get total count for pagination
    const total = await AuditLog.countDocuments(filter);
    
    res.json({
      auditLogs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    next(err);
  }
});

// Get audit log by ID
auditRouter.get('/:id', async (req, res, next) => {
  try {
    const auditLog = await AuditLog.findById(req.params.id)
      .populate('user', 'name email role');
    
    if (!auditLog) {
      return res.status(404).json({ message: 'Audit log not found' });
    }
    
    res.json(auditLog);
  } catch (err) {
    next(err);
  }
});

// Get user activity
auditRouter.get('/user/:userId/activity', async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { startDate, endDate, action, entity, limit = 100 } = req.query;
    
    const options = {};
    if (startDate) options.startDate = new Date(startDate);
    if (endDate) options.endDate = new Date(endDate);
    if (action) options.action = action;
    if (entity) options.entity = entity;
    if (limit) options.limit = parseInt(limit);
    
    const activity = await AuditLog.getUserActivity(userId, options);
    
    res.json(activity);
  } catch (err) {
    next(err);
  }
});

// Get entity history
auditRouter.get('/entity/:entity/:entityId/history', async (req, res, next) => {
  try {
    const { entity, entityId } = req.params;
    const { startDate, endDate, action, limit = 100 } = req.query;
    
    const options = {};
    if (startDate) options.startDate = new Date(startDate);
    if (endDate) options.endDate = new Date(endDate);
    if (action) options.action = action;
    if (limit) options.limit = parseInt(limit);
    
    const history = await AuditLog.getEntityHistory(entity, entityId, options);
    
    res.json(history);
  } catch (err) {
    next(err);
  }
});

// Get security events
auditRouter.get('/security/events', async (req, res, next) => {
  try {
    const { startDate, endDate, limit = 100 } = req.query;
    
    const options = {};
    if (startDate) options.startDate = new Date(startDate);
    if (endDate) options.endDate = new Date(endDate);
    if (limit) options.limit = parseInt(limit);
    
    const securityEvents = await AuditLog.getSecurityEvents(options);
    
    res.json(securityEvents);
  } catch (err) {
    next(err);
  }
});

// Get audit statistics
auditRouter.get('/statistics', async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    
    const options = {};
    if (startDate) options.startDate = new Date(startDate);
    if (endDate) options.endDate = new Date(endDate);
    
    const statistics = await AuditLog.getStatistics(options);
    
    res.json(statistics);
  } catch (err) {
    next(err);
  }
});

// Get audit log statistics by action
auditRouter.get('/statistics/actions', async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    
    const matchQuery = {};
    if (startDate) matchQuery.createdAt = { $gte: new Date(startDate) };
    if (endDate) {
      matchQuery.createdAt = { 
        ...matchQuery.createdAt, 
        $lte: new Date(endDate) 
      };
    }
    
    const actionStats = await AuditLog.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$action',
          count: { $sum: 1 },
          successCount: {
            $sum: { $cond: [{ $eq: ['$status', 'SUCCESS'] }, 1, 0] }
          },
          failedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'FAILED'] }, 1, 0] }
          }
        }
      },
      {
        $project: {
          action: '$_id',
          count: 1,
          successCount: 1,
          failedCount: 1,
          successRate: {
            $multiply: [
              { $divide: ['$successCount', '$count'] },
              100
            ]
          }
        }
      },
      { $sort: { count: -1 } }
    ]);
    
    res.json(actionStats);
  } catch (err) {
    next(err);
  }
});

// Get audit log statistics by entity
auditRouter.get('/statistics/entities', async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    
    const matchQuery = {};
    if (startDate) matchQuery.createdAt = { $gte: new Date(startDate) };
    if (endDate) {
      matchQuery.createdAt = { 
        ...matchQuery.createdAt, 
        $lte: new Date(endDate) 
      };
    }
    
    const entityStats = await AuditLog.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$entity',
          count: { $sum: 1 },
          uniqueUsers: { $addToSet: '$user' },
          actions: { $addToSet: '$action' }
        }
      },
      {
        $project: {
          entity: '$_id',
          count: 1,
          uniqueUsers: { $size: '$uniqueUsers' },
          actions: { $size: '$actions' }
        }
      },
      { $sort: { count: -1 } }
    ]);
    
    res.json(entityStats);
  } catch (err) {
    next(err);
  }
});


