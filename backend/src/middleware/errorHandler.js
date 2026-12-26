// middleware/errorHandler.js
// The LAST middleware. Any error thrown anywhere in the app ends up here.
// We convert it into a safe, consistent JSON response.

const ApiError = require('../utils/apiError');
const logger = require('../utils/logger');

const errorHandler = (err, req, res, next) => {
  // Zod validation errors thrown manually
  if (err.name === 'ZodError') {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: err.flatten(),
    });
  }

  // Our own typed errors
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({ success: false, message: err.message });
  }

  // Prisma duplicate-value error (e.g. same email twice)
  if (err.code === 'P2002') {
    return res.status(409).json({
      success: false,
      message: 'A record with this value already exists (duplicate).',
    });
  }

  // Prisma "record not found" error
  if (err.code === 'P2025') {
    return res.status(404).json({ success: false, message: 'Record not found.' });
  }

  // Unexpected error — log details server-side, send generic message to client
  logger.error(err.stack || err.message);
  return res.status(500).json({ success: false, message: 'Internal server error' });
};

module.exports = errorHandler;
