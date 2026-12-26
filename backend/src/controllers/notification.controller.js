// controllers/notification.controller.js
// Turns HTTP requests into notification service calls and sends JSON back.

const asyncHandler = require('../utils/asyncHandler');
const {
  listMyNotifications,
  getUnreadCount,
  markOneRead,
  markAllRead,
} = require('../services/notification.service');

const list = asyncHandler(async (req, res) => {
  const result = await listMyNotifications(req.user.id, req.query);
  res.json({
    success: true,
    data: result.notifications,
    unreadCount: result.unreadCount,
    pagination: result.pagination,
  });
});

const unreadCount = asyncHandler(async (req, res) => {
  const count = await getUnreadCount(req.user.id);
  res.json({ success: true, data: { unreadCount: count } });
});

const markRead = asyncHandler(async (req, res) => {
  const notification = await markOneRead(req.user.id, parseInt(req.params.id, 10));
  res.json({ success: true, message: 'Marked as read', data: notification });
});

const markAll = asyncHandler(async (req, res) => {
  const count = await markAllRead(req.user.id);
  res.json({ success: true, message: `${count} notification(s) marked as read` });
});

module.exports = { list, unreadCount, markRead, markAll };
