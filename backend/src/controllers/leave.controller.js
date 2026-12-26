// controllers/leave.controller.js
// Turns HTTP requests into leave service calls and sends JSON back.

const asyncHandler = require('../utils/asyncHandler');
const {
  applyLeave,
  listMyLeaves,
  listLeaves,
  cancelLeave,
  decideLeave,
} = require('../services/leave.service');
const { logAction } = require('../services/audit.service');

const apply = asyncHandler(async (req, res) => {
  const request = await applyLeave(req.user.employeeId, req.body);
  await logAction({
    userId: req.user.id,
    action: 'APPLY',
    entity: 'LeaveRequest',
    entityId: request.id,
    description: `Applied for ${req.body.leaveType} leave`,
    ipAddress: req.ip,
  });
  res.status(201).json({ success: true, message: 'Leave request submitted', data: request });
});

const listMine = asyncHandler(async (req, res) => {
  const requests = await listMyLeaves(req.user.employeeId, req.query);
  res.json({ success: true, data: requests });
});

const list = asyncHandler(async (req, res) => {
  const result = await listLeaves(req.query);
  res.json({ success: true, data: result.requests, pagination: result.pagination });
});

const cancel = asyncHandler(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  await cancelLeave(req.user.employeeId, id);
  await logAction({
    userId: req.user.id,
    action: 'CANCEL',
    entity: 'LeaveRequest',
    entityId: id,
    description: 'Cancelled own pending leave request',
    ipAddress: req.ip,
  });
  res.json({ success: true, message: 'Leave request cancelled' });
});

const decide = asyncHandler(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const updated = await decideLeave(id, req.user.id, req.body);
  await logAction({
    userId: req.user.id,
    action: req.body.status,
    entity: 'LeaveRequest',
    entityId: id,
    description: `Leave request ${req.body.status.toLowerCase()}`,
    ipAddress: req.ip,
  });
  res.json({ success: true, message: `Leave ${req.body.status.toLowerCase()}`, data: updated });
});

module.exports = { apply, listMine, list, cancel, decide };
