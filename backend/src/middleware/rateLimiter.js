// middleware/rateLimiter.js
// Stops abuse: if someone sends too many requests, we temporarily block them.
// "authLimiter" is stricter for login/register to prevent password guessing.
//
// While developing on your own computer (NODE_ENV=development) the limits are
// relaxed, so clicking through many pages doesn't lock you out. When the app goes
// live (NODE_ENV=production), the strict limits from your .env file apply.

const rateLimit = require('express-rate-limit');
const { rateLimitMax, isProduction } = require('../config/env');

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isProduction ? rateLimitMax : Math.max(rateLimitMax, 5000),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});

const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: isProduction ? 20 : 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later.',
  },
});

module.exports = { apiLimiter, authLimiter };
