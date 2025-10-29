import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    title: { 
      type: String, 
      required: [true, 'Notification title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters']
    },
    message: { 
      type: String, 
      required: [true, 'Notification message is required'],
      trim: true,
      maxlength: [1000, 'Message cannot exceed 1000 characters']
    },
    type: { 
      type: String, 
      required: [true, 'Notification type is required'],
      enum: ['Info', 'Success', 'Warning', 'Error', 'Announcement', 'Result', 'Exam', 'Assignment']
    },
    priority: { 
      type: String, 
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium'
    },
    recipients: [{
      user: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User',
        required: true
      },
      role: { 
        type: String, 
        enum: ['admin', 'teacher', 'student'],
        required: true
      },
      isRead: { type: Boolean, default: false },
      readAt: Date
    }],
    sender: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User',
      required: [true, 'Sender is required']
    },
    category: { 
      type: String,
      enum: ['System', 'Academic', 'Administrative', 'Personal', 'Emergency'],
      default: 'System'
    },
    relatedEntity: {
      type: { 
        type: String,
        enum: ['Student', 'Teacher', 'Subject', 'Result', 'Exam', 'Assignment']
      },
      id: { type: mongoose.Schema.Types.ObjectId }
    },
    scheduledAt: Date,
    expiresAt: Date,
    isActive: { type: Boolean, default: true },
    isGlobal: { type: Boolean, default: false },
    attachments: [{
      name: { type: String, required: true },
      url: { type: String, required: true },
      type: { type: String, required: true },
      size: Number
    }],
    metadata: {
      ipAddress: String,
      userAgent: String,
      deviceInfo: String
    }
  },
  { 
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Indexes for better query performance
notificationSchema.index({ type: 1 });
notificationSchema.index({ priority: 1 });
notificationSchema.index({ category: 1 });
notificationSchema.index({ sender: 1 });
notificationSchema.index({ isActive: 1 });
notificationSchema.index({ isGlobal: 1 });
notificationSchema.index({ scheduledAt: 1 });
notificationSchema.index({ expiresAt: 1 });
notificationSchema.index({ createdAt: -1 });

// Index for recipient queries
notificationSchema.index({ 'recipients.user': 1 });
notificationSchema.index({ 'recipients.isRead': 1 });

// Virtual for notification info
notificationSchema.virtual('notificationInfo').get(function() {
  return `${this.type}: ${this.title}`;
});

// Virtual for read count
notificationSchema.virtual('readCount').get(function() {
  return this.recipients.filter(r => r.isRead).length;
});

// Virtual for unread count
notificationSchema.virtual('unreadCount').get(function() {
  return this.recipients.filter(r => !r.isRead).length;
});

// Method to mark as read for a specific user
notificationSchema.methods.markAsRead = function(userId) {
  const recipient = this.recipients.find(r => r.user.toString() === userId.toString());
  if (recipient && !recipient.isRead) {
    recipient.isRead = true;
    recipient.readAt = new Date();
    return this.save();
  }
  return Promise.resolve(this);
};

// Method to mark as unread for a specific user
notificationSchema.methods.markAsUnread = function(userId) {
  const recipient = this.recipients.find(r => r.user.toString() === userId.toString());
  if (recipient && recipient.isRead) {
    recipient.isRead = false;
    recipient.readAt = undefined;
    return this.save();
  }
  return Promise.resolve(this);
};

// Static method to get notifications for a user
notificationSchema.statics.getUserNotifications = function(userId, options = {}) {
  const query = {
    'recipients.user': userId,
    isActive: true
  };
  
  if (options.unreadOnly) {
    query['recipients.isRead'] = false;
  }
  
  if (options.type) {
    query.type = options.type;
  }
  
  if (options.category) {
    query.category = options.category;
  }
  
  return this.find(query)
    .populate('sender', 'name email role')
    .populate('recipients.user', 'name email role')
    .sort({ createdAt: -1 })
    .limit(options.limit || 50);
};

// Static method to create notification for multiple users
notificationSchema.statics.createForUsers = async function(notificationData, userIds) {
  const recipients = userIds.map(userId => ({
    user: userId,
    role: notificationData.role || 'student',
    isRead: false
  }));
  
  const notification = new this({
    ...notificationData,
    recipients
  });
  
  return notification.save();
};

// Static method to create global notification
notificationSchema.statics.createGlobal = async function(notificationData) {
  const User = mongoose.model('User');
  const users = await User.find({ isActive: true });
  
  const recipients = users.map(user => ({
    user: user._id,
    role: user.role,
    isRead: false
  }));
  
  const notification = new this({
    ...notificationData,
    recipients,
    isGlobal: true
  });
  
  return notification.save();
};

export const Notification = mongoose.models.Notification || mongoose.model('Notification', notificationSchema);


