// services/notification.service.js
// Notification "brain": list your own messages, count unread, mark as read.
// Every query is limited to the logged-in user, so nobody can read someone else's.

const prisma = require('../config/db');
const ApiError = require('../utils/apiError');

async function listMyNotifications(userId, query) {
  const where = { userId };
  if (query.unread === 'true') where.isRead = false;

  const skip = (query.page - 1) * query.limit;
  const [notifications, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, isRead: false } }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

async function getUnreadCount(userId) {
  return prisma.notification.count({ where: { userId, isRead: false } });
}

async function markOneRead(userId, id) {
  const notification = await prisma.notification.findFirst({ where: { id, userId } });
  if (!notification) throw new ApiError(404, 'Notification not found.');
  if (notification.isRead) return notification;
  return prisma.notification.update({ where: { id }, data: { isRead: true } });
}

async function markAllRead(userId) {
  const result = await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
  return result.count;
}

module.exports = { listMyNotifications, getUnreadCount, markOneRead, markAllRead };
