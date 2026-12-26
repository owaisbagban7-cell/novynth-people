// routes/auth.routes.js
// Maps URLs to controller functions, with validation + rate limiting.

const express = require('express');
const router = express.Router();

const { register, login, logout, me } = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimiter');
const { registerSchema, loginSchema } = require('../validators/auth.validators');

// Public routes (rate-limited to stop password guessing)
router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/login', authLimiter, validate(loginSchema), login);

// Protected routes (require a valid token)
router.post('/logout', protect, logout);
router.get('/me', protect, me);

module.exports = router;
