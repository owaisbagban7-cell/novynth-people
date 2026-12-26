// controllers/calendar.controller.js
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/apiError');
const { logAction } = require('../services/audit.service');
const service = require('../services/calendar.service');

const calendar = asyncHandler(async (req, res) => {
  const data = await service.getCalendar(req.user, req.query);
  res.json({ success: true, data });
});

const holidays = asyncHandler(async (req, res) => {
  const { from, to } = req.query;
  const data = await service.listHolidays(from || '1900-01-01', to || '2999-12-31');
  res.json({ success: true, data });
});

const createHoliday = asyncHandler(async (req, res) => {
  const holiday = await service.createHoliday(req.body);
  await logAction({
    userId: req.user.id,
    action: 'CREATE',
    entity: 'Holiday',
    entityId: holiday.id,
    description: `Added holiday ${holiday.name} (${holiday.date})`,
    ipAddress: req.ip,
  });
  res.status(201).json({ success: true, message: 'Holiday added', data: holiday });
});

const removeHoliday = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new ApiError(400, 'Invalid holiday id.');
  const removed = await service.deleteHoliday(id);
  await logAction({
    userId: req.user.id,
    action: 'DELETE',
    entity: 'Holiday',
    entityId: id,
    description: `Removed holiday ${removed.name} (${removed.date})`,
    ipAddress: req.ip,
  });
  res.json({ success: true, message: 'Holiday removed', data: removed });
});

module.exports = { calendar, holidays, createHoliday, removeHoliday };
