// routes/analytics.routes.js
// Dashboard numbers. Only Super Admins and HR Admins can see them.

const express = require('express');
const router = express.Router();

const c = require('../controllers/analytics.controller');
const { protect, restrictTo } = require('../middleware/auth');

const adminOnly = restrictTo('SUPER_ADMIN', 'HR_ADMIN');

router.get('/dashboard', protect, adminOnly, c.dashboard);

module.exports = router;
