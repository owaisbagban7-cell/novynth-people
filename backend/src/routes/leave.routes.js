// routes/leave.routes.js
// Maps leave URLs to controllers, with login checks, roles and validation.

const express = require('express');
const router = express.Router();

const c = require('../controllers/leave.controller');
const { protect, restrictTo } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  applySchema,
  decisionSchema,
  listQuerySchema,
  myQuerySchema,
} = require('../validators/leave.validators');

const adminOnly = restrictTo('SUPER_ADMIN', 'HR_ADMIN');

// Employee actions
router.post('/', protect, validate(applySchema), c.apply);
router.get('/me', protect, validate(myQuerySchema, 'query'), c.listMine);
router.post('/:id/cancel', protect, c.cancel);

// Admin actions
router.get('/', protect, adminOnly, validate(listQuerySchema, 'query'), c.list);
router.put('/:id/decision', protect, adminOnly, validate(decisionSchema), c.decide);

module.exports = router;
