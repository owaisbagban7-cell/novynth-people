// utils/asyncHandler.js
// Wraps an async route handler so we don't have to write try/catch everywhere.
// If the handler throws, the error is passed to our error handler automatically.

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
