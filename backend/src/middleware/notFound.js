// middleware/notFound.js
// If no route matched the request, we send a clean 404 instead of crashing.

const notFound = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

module.exports = notFound;
