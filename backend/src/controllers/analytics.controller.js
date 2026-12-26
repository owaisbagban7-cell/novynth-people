// controllers/analytics.controller.js
// Sends the dashboard numbers back as JSON.

const asyncHandler = require('../utils/asyncHandler');
const { getDashboard } = require('../services/analytics.service');

const dashboard = asyncHandler(async (req, res) => {
  const data = await getDashboard();
  res.json({ success: true, data });
});

module.exports = { dashboard };
