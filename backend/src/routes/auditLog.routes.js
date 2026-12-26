// routes/auditLog.routes.js
// The audit log is sensitive, so only Super Admins can read it.

const express = require('express');
const router = express.Router();

const c = require('../controllers/auditLog.controller');
const { protect, restrictTo } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { listQuerySchema } = require('../validators/auditLog.validators');

router.get('/', protect, restrictTo('SUPER_ADMIN'), validate(listQuerySchema, 'query'), c.list);

module.exports = router;
