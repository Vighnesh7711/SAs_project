import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    action: { 
      type: String, 
      required: [true, 'Action is required'],
      enum: [
        'CREATE', 'READ', 'UPDATE', 'DELETE',
        'LOGIN', 'LOGOUT', 'REGISTER',
        'ENTER_MARKS', 'MODIFY_MARKS', 'PUBLISH_RESULTS',
        'ASSIGN_TEACHER', 'ASSIGN_SUBJECT',
        'CHANGE_PASSWORD', 'RESET_PASSWORD',
        'UPLOAD_FILE', 'DOWNLOAD_FILE',
        'EXPORT_DATA', 'IMPORT_DATA',
        'SEND_NOTIFICATION', 'VIEW_REPORT',
        'GRANT_PERMISSION', 'REVOKE_PERMISSION'
      ]
    },
    entity: { 
      type: String, 
      required: [true, 'Entity is required'],
      enum: ['User', 'Student', 'Teacher', 'Subject', 'Result', 'Department', 'AcademicYear', 'Semester', 'Notification']
    },
    entityId: { 
      type: mongoose.Schema.Types.ObjectId,
      required: false,
      default: null
    },
    user: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User',
      required: false,
      default: null
    },
    userRole: { 
      type: String, 
      enum: ['admin', 'teacher', 'student', 'anonymous'],
      required: [true, 'User role is required'],
      default: 'anonymous'
    },
    description: { 
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters']
    },
    oldValues: mongoose.Schema.Types.Mixed,
    newValues: mongoose.Schema.Types.Mixed,
    changes: [{
      field: { type: String, required: true },
      oldValue: mongoose.Schema.Types.Mixed,
      newValue: mongoose.Schema.Types.Mixed
    }],
    ipAddress: { 
      type: String,
      required: [true, 'IP address is required']
    },
    userAgent: String,
    deviceInfo: {
      type: String,
      os: String,
      browser: String,
      version: String
    },
    location: {
      country: String,
      region: String,
      city: String,
      coordinates: {
        latitude: Number,
        longitude: Number
      }
    },
    sessionId: String,
    requestId: String,
    status: { 
      type: String, 
      enum: ['SUCCESS', 'FAILED', 'PENDING'],
      default: 'SUCCESS'
    },
    errorMessage: String,
    severity: { 
      type: String, 
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      default: 'LOW'
    },
    tags: [String],
    metadata: mongoose.Schema.Types.Mixed
  },
  { 
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Indexes for better query performance
auditLogSchema.index({ action: 1 });
auditLogSchema.index({ entity: 1 });
auditLogSchema.index({ entityId: 1 });
auditLogSchema.index({ user: 1 });
auditLogSchema.index({ userRole: 1 });
auditLogSchema.index({ status: 1 });
auditLogSchema.index({ severity: 1 });
auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ ipAddress: 1 });

// Compound indexes for common queries
auditLogSchema.index({ user: 1, createdAt: -1 });
auditLogSchema.index({ entity: 1, entityId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, entity: 1, createdAt: -1 });

// Virtual for audit info
auditLogSchema.virtual('auditInfo').get(function() {
  return `${this.action} ${this.entity} by ${this.userRole}`;
});

// Virtual for risk level
auditLogSchema.virtual('riskLevel').get(function() {
  const criticalActions = ['DELETE', 'CHANGE_PASSWORD', 'RESET_PASSWORD', 'GRANT_PERMISSION', 'REVOKE_PERMISSION'];
  const highRiskActions = ['UPDATE', 'MODIFY_MARKS', 'PUBLISH_RESULTS', 'ASSIGN_TEACHER'];
  
  if (criticalActions.includes(this.action)) return 'CRITICAL';
  if (highRiskActions.includes(this.action)) return 'HIGH';
  if (this.status === 'FAILED') return 'MEDIUM';
  return 'LOW';
});

// Static method to log an action
auditLogSchema.statics.logAction = async function(data) {
  const log = new this({
    action: data.action,
    entity: data.entity,
    entityId: data.entityId,
    user: data.user,
    userRole: data.userRole,
    description: data.description,
    oldValues: data.oldValues,
    newValues: data.newValues,
    changes: data.changes,
    ipAddress: data.ipAddress,
    userAgent: data.userAgent,
    deviceInfo: data.deviceInfo,
    location: data.location,
    sessionId: data.sessionId,
    requestId: data.requestId,
    status: data.status || 'SUCCESS',
    errorMessage: data.errorMessage,
    severity: data.severity || 'LOW',
    tags: data.tags,
    metadata: data.metadata
  });
  
  return log.save();
};

// Static method to get user activity
auditLogSchema.statics.getUserActivity = function(userId, options = {}) {
  const query = { user: userId };
  
  if (options.startDate) {
    query.createdAt = { $gte: options.startDate };
  }
  
  if (options.endDate) {
    query.createdAt = { ...query.createdAt, $lte: options.endDate };
  }
  
  if (options.action) {
    query.action = options.action;
  }
  
  if (options.entity) {
    query.entity = options.entity;
  }
  
  return this.find(query)
    .populate('user', 'name email role')
    .sort({ createdAt: -1 })
    .limit(options.limit || 100);
};

// Static method to get entity history
auditLogSchema.statics.getEntityHistory = function(entity, entityId, options = {}) {
  const query = { entity, entityId };
  
  if (options.startDate) {
    query.createdAt = { $gte: options.startDate };
  }
  
  if (options.endDate) {
    query.createdAt = { ...query.createdAt, $lte: options.endDate };
  }
  
  if (options.action) {
    query.action = options.action;
  }
  
  return this.find(query)
    .populate('user', 'name email role')
    .sort({ createdAt: -1 })
    .limit(options.limit || 100);
};

// Static method to get security events
auditLogSchema.statics.getSecurityEvents = function(options = {}) {
  const query = {
    $or: [
      { action: { $in: ['LOGIN', 'LOGOUT', 'CHANGE_PASSWORD', 'RESET_PASSWORD'] } },
      { status: 'FAILED' },
      { severity: { $in: ['HIGH', 'CRITICAL'] } }
    ]
  };
  
  if (options.startDate) {
    query.createdAt = { $gte: options.startDate };
  }
  
  if (options.endDate) {
    query.createdAt = { ...query.createdAt, $lte: options.endDate };
  }
  
  return this.find(query)
    .populate('user', 'name email role')
    .sort({ createdAt: -1 })
    .limit(options.limit || 100);
};

// Static method to get statistics
auditLogSchema.statics.getStatistics = async function(options = {}) {
  const matchQuery = {};
  
  if (options.startDate) {
    matchQuery.createdAt = { $gte: options.startDate };
  }
  
  if (options.endDate) {
    matchQuery.createdAt = { ...matchQuery.createdAt, $lte: options.endDate };
  }
  
  const pipeline = [
    { $match: matchQuery },
    {
      $group: {
        _id: null,
        totalActions: { $sum: 1 },
        uniqueUsers: { $addToSet: '$user' },
        actionsByType: {
          $push: {
            action: '$action',
            entity: '$entity',
            status: '$status'
          }
        },
        failedActions: {
          $sum: { $cond: [{ $eq: ['$status', 'FAILED'] }, 1, 0] }
        }
      }
    },
    {
      $project: {
        totalActions: 1,
        uniqueUsers: { $size: '$uniqueUsers' },
        failedActions: 1,
        successRate: {
          $multiply: [
            { $divide: [{ $subtract: ['$totalActions', '$failedActions'] }, '$totalActions'] },
            100
          ]
        }
      }
    }
  ];
  
  const result = await this.aggregate(pipeline);
  return result[0] || {
    totalActions: 0,
    uniqueUsers: 0,
    failedActions: 0,
    successRate: 0
  };
};

export const AuditLog = mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);
