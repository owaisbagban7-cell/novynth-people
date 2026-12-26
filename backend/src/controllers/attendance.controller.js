// controllers/attendance.controller.js
// Turns HTTP requests into attendance service calls and sends JSON back.

const asyncHandler = require('../utils/asyncHandler');
const {
  checkIn,
  checkOut,
  getToday,
  listMine,
  listAttendance,
  summary,
  markAttendance,
  updateAttendance,
} = require('../services/attendance.service');
const { logAction } = require('../services/audit.service');

// Employee: check in for today
const doCheckIn = asyncHandler(async (req, res) => {
  const record = await checkIn(req.user.employeeId);
  res.status(201).json({ success: true, message: 'Checked in successfully', data: record });
});

// Employee: check out for today
const doCheckOut = asyncHandler(async (req, res) => {
  const record = await checkOut(req.user.employeeId);
  res.json({ success: true, message: 'Checked out successfully', data: record });
});

// Employee: today's record (or null if not checked in yet)
const today = asyncHandler(async (req, res) => {
  const record = await getToday(req.user.employeeId);
  res.json({ success: true, data: record });
});

// Employee: my own history
const listMyAttendance = asyncHandler(async (req, res) => {
  const records = await listMine(req.user.employeeId, req.query);
  res.json({ success: true, data: records });
});

// Admin: paginated list with filters
const list = asyncHandler(async (req, res) => {
  const result = await listAttendance(req.query);
  res.json({ success: true, data: result.records, pagination: result.pagination });
});

// Admin: how many present / late / absent today (or a chosen date)
const getSummary = asyncHandler(async (req, res) => {
  const counts = await summary(req.query.date);
  res.json({ success: true, data: counts });
});

// Admin: record or correct one employee's day
const mark = asyncHandler(async (req, res) => {
  const record = await markAttendance(req.body);
  await logAction({
    userId: req.user.id,
    action: 'MARK',
    entity: 'Attendance',
    entityId: record.id,
    description: `Marked employee ${req.body.employeeId} as ${req.body.status} on ${req.body.date}`,
    ipAddress: req.ip,
  });
  res.json({ success: true, message: 'Attendance saved', data: record });
});

// Admin: edit an existing record
const update = asyncHandler(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const record = await updateAttendance(id, req.body);
  await logAction({
    userId: req.user.id,
    action: 'UPDATE',
    entity: 'Attendance',
    entityId: id,
    description: `Updated attendance record ${id}`,
    ipAddress: req.ip,
  });
  res.json({ success: true, message: 'Attendance updated', data: record });
});

module.exports = {
  doCheckIn,
  doCheckOut,
  today,
  listMyAttendance,
  list,
  getSummary,
  mark,
  update,
};
