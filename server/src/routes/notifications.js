import { Router } from 'express';
import { Notification } from '../models/Notification.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

export const notificationsRouter = Router();

// All routes require authentication
notificationsRouter.use(requireAuth);

// Get user's notifications
notificationsRouter.get('/', async (req, res, next) => {
  try {
    const { unreadOnly, type, category, limit = 50 } = req.query;
    
    const notifications = await Notification.getUserNotifications(req.user.sub, {
      unreadOnly: unreadOnly === 'true',
      type,
      category,
      limit: parseInt(limit)
    });
    
    res.json(notifications);
  } catch (err) {
    next(err);
  }
});

// Mark notification as read
notificationsRouter.put('/:id/read', async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);
    
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    // Check if user is recipient
    const recipient = notification.recipients.find(r => 
      r.user.toString() === req.user.sub.toString()
    );
    
    if (!recipient) {
      return res.status(403).json({ message: 'Not authorized to mark this notification as read' });
    }
    
    await notification.markAsRead(req.user.sub);
    
    res.json({ message: 'Notification marked as read' });
  } catch (err) {
    next(err);
  }
});

// Mark notification as unread
notificationsRouter.put('/:id/unread', async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);
    
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    // Check if user is recipient
    const recipient = notification.recipients.find(r => 
      r.user.toString() === req.user.sub.toString()
    );
    
    if (!recipient) {
      return res.status(403).json({ message: 'Not authorized to mark this notification as unread' });
    }
    
    await notification.markAsUnread(req.user.sub);
    
    res.json({ message: 'Notification marked as unread' });
  } catch (err) {
    next(err);
  }
});

// Mark all notifications as read
notificationsRouter.put('/mark-all-read', async (req, res, next) => {
  try {
    await Notification.updateMany(
      {
        'recipients.user': req.user.sub,
        'recipients.isRead': false
      },
      {
        $set: {
          'recipients.$.isRead': true,
          'recipients.$.readAt': new Date()
        }
      }
    );
    
    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    next(err);
  }
});

// Get notification statistics
notificationsRouter.get('/stats', async (req, res, next) => {
  try {
    const totalNotifications = await Notification.countDocuments({
      'recipients.user': req.user.sub
    });
    
    const unreadNotifications = await Notification.countDocuments({
      'recipients.user': req.user.sub,
      'recipients.isRead': false
    });
    
    const readNotifications = totalNotifications - unreadNotifications;
    
    res.json({
      total: totalNotifications,
      unread: unreadNotifications,
      read: readNotifications
    });
  } catch (err) {
    next(err);
  }
});

// Admin routes for creating notifications
notificationsRouter.use(requireRole(['admin']));

// Create notification for specific users
notificationsRouter.post('/create', async (req, res, next) => {
  try {
    const { title, message, type, priority, category, userIds } = req.body;
    
    if (!title || !message || !userIds || !Array.isArray(userIds)) {
      return res.status(400).json({ 
        message: 'Missing required fields: title, message, userIds' 
      });
    }
    
    const notification = await Notification.createForUsers({
      title,
      message,
      type: type || 'Info',
      priority: priority || 'Medium',
      category: category || 'System',
      sender: req.user.sub
    }, userIds);
    
    res.status(201).json({
      message: 'Notification created successfully',
      notification: {
        id: notification._id,
        title: notification.title,
        recipients: userIds.length
      }
    });
  } catch (err) {
    next(err);
  }
});

// Create global notification
notificationsRouter.post('/create-global', async (req, res, next) => {
  try {
    const { title, message, type, priority, category } = req.body;
    
    if (!title || !message) {
      return res.status(400).json({ 
        message: 'Missing required fields: title, message' 
      });
    }
    
    const notification = await Notification.createGlobal({
      title,
      message,
      type: type || 'Info',
      priority: priority || 'Medium',
      category: category || 'System',
      sender: req.user.sub
    });
    
    res.status(201).json({
      message: 'Global notification created successfully',
      notification: {
        id: notification._id,
        title: notification.title,
        recipients: notification.recipients.length
      }
    });
  } catch (err) {
    next(err);
  }
});


