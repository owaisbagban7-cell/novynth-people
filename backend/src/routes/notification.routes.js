// routes/notification.routes.js
// Every notification route needs a login. Each user only sees their own.

const express = require('express');
const router = express.Router();

const c = require('../controllers/notification.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { listQuerySchema } = require('../validators/notification.validators');

router.get('/', protect, validate(listQuerySchema, 'query'), c.list);
router.get('/unread-count', protect, c.unreadCount);
router.put('/read-all', protect, c.markAll);
router.put('/:id/read', protect, c.markRead);

module.exports = router;
