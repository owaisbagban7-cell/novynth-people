// middleware/auth.js
// protect()  -> makes sure the request comes from a logged-in user.
// restrictTo(...) -> makes sure the user has one of the allowed roles.

const { verifyToken } = require('../utils/jwt');
const ApiError = require('../utils/apiError');

function protect(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new ApiError(401, 'Not authenticated. Please log in.');
    }

    const token = header.split(' ')[1];
    const decoded = verifyToken(token); // { id, role, email }
    req.user = decoded;
    next();
  } catch (err) {
    next(err);
  }
}

function restrictTo(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action.'));
    }
    next();
  };
}

module.exports = { protect, restrictTo };
