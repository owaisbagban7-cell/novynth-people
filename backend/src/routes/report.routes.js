// routes/report.routes.js
// Reports contain company-wide HR data, so only admins can run them.
const express = require('express');
const router = express.Router();

const c = require('../controllers/report.controller');
const { protect, restrictTo } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { reportQuerySchema } = require('../validators/report.validators');

const adminOnly = restrictTo('SUPER_ADMIN', 'HR_ADMIN');

// GET /api/reports/attendance | /leave | /employees
router.get('/:type', protect, adminOnly, validate(reportQuerySchema, 'query'), c.run);

module.exports = router;
