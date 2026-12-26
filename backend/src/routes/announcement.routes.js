// routes/announcement.routes.js
const express = require('express');
const router = express.Router();

const c = require('../controllers/announcement.controller');
const { protect, restrictTo } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { listQuerySchema, createSchema, updateSchema } = require('../validators/announcement.validators');

const adminOnly = restrictTo('SUPER_ADMIN', 'HR_ADMIN');

// Everyone logged in sees the announcements meant for them
router.get('/', protect, validate(listQuerySchema, 'query'), c.list);
router.post('/:id/read', protect, c.markRead);

// Only admins publish and edit
router.post('/', protect, adminOnly, validate(createSchema), c.create);
router.put('/:id', protect, adminOnly, validate(updateSchema), c.update);

module.exports = router;
