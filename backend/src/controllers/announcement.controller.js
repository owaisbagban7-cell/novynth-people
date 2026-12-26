// controllers/announcement.controller.js
// Turns HTTP requests into announcement service calls and sends JSON back.

const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/apiError');
const { logAction } = require('../services/audit.service');
const service = require('../services/announcement.service');

function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw new ApiError(400, 'Invalid announcement id.');
  return id;
}

const list = asyncHandler(async (req, res) => {
  const result = await service.listAnnouncements(req.user, req.query);
  res.json({ success: true, data: result });
});

const create = asyncHandler(async (req, res) => {
  const announcement = await service.createAnnouncement(req.user, req.body);
  await logAction({
    userId: req.user.id,
    action: 'CREATE',
    entity: 'Announcement',
    entityId: announcement.id,
    description: `Published announcement: ${announcement.title}`,
    ipAddress: req.ip,
  });
  res.status(201).json({ success: true, message: 'Announcement published', data: announcement });
});

const update = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const announcement = await service.updateAnnouncement(req.user, id, req.body);
  await logAction({
    userId: req.user.id,
    action: 'UPDATE',
    entity: 'Announcement',
    entityId: id,
    description: `Updated announcement: ${announcement.title}`,
    ipAddress: req.ip,
  });
  res.json({ success: true, message: 'Announcement updated', data: announcement });
});

const markRead = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const result = await service.markRead(req.user, id);
  res.json({ success: true, message: 'Marked as read', data: result });
});

module.exports = { list, create, update, markRead };
