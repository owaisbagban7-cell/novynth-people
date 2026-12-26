// routes/attendance.routes.js
// Maps attendance URLs to controllers, with login checks, roles and validation.

const express = require('express');
const router = express.Router();

const c = require('../controllers/attendance.controller');
const { protect, restrictTo } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  listQuerySchema,
  myQuerySchema,
  dateQuerySchema,
  markSchema,
  updateSchema,
} = require('../validators/attendance.validators');

const adminOnly = restrictTo('SUPER_ADMIN', 'HR_ADMIN');

// Employee actions (any logged-in user with a linked employee profile)
router.post('/check-in', protect, c.doCheckIn);
router.post('/check-out', protect, c.doCheckOut);
router.get('/today', protect, c.today);
router.get('/me', protect, validate(myQuerySchema, 'query'), c.listMyAttendance);

// Admin actions
router.get('/summary', protect, adminOnly, validate(dateQuerySchema, 'query'), c.getSummary);
router.get('/', protect, adminOnly, validate(listQuerySchema, 'query'), c.list);
router.post('/mark', protect, adminOnly, validate(markSchema), c.mark);
router.put('/:id', protect, adminOnly, validate(updateSchema), c.update);

module.exports = router;
