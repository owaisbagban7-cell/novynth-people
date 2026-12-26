// controllers/auditLog.controller.js
const asyncHandler = require('../utils/asyncHandler');
const { listAuditLogs } = require('../services/auditLog.service');

const list = asyncHandler(async (req, res) => {
  const result = await listAuditLogs(req.query);
  res.json({ success: true, data: result.logs, pagination: result.pagination });
});

module.exports = { list };
