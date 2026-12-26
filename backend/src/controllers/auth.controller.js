// controllers/auth.controller.js
// Receives the HTTP request, calls the service, and sends the response.

const asyncHandler = require('../utils/asyncHandler');
const { registerUser, loginUser, getCurrentUser } = require('../services/auth.service');
const { protect } = require('../middleware/auth');
const { logAction } = require('../services/audit.service');

const register = asyncHandler(async (req, res) => {
  const { user, token } = await registerUser(req.body);
  await logAction({
    userId: user.id,
    action: 'REGISTER',
    entity: 'User',
    entityId: user.id,
    description: `User registered: ${user.email}`,
    ipAddress: req.ip,
  });
  res.status(201).json({
    success: true,
    message: 'Registration successful',
    data: { user, token },
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const { user, token } = await loginUser(email, password);
  await logAction({
    userId: user.id,
    action: 'LOGIN',
    entity: 'User',
    entityId: user.id,
    description: `User logged in: ${user.email}`,
    ipAddress: req.ip,
  });
  res.json({ success: true, message: 'Login successful', data: { user, token } });
});

const logout = asyncHandler(async (req, res) => {
  // With JWT, the client simply deletes the token. We still log it for security.
  if (req.user) {
    await logAction({
      userId: req.user.id,
      action: 'LOGOUT',
      entity: 'User',
      entityId: req.user.id,
      description: `User logged out: ${req.user.email}`,
      ipAddress: req.ip,
    });
  }
  res.json({ success: true, message: 'Logout successful' });
});

const me = asyncHandler(async (req, res) => {
  const user = await getCurrentUser(req.user.id);
  res.json({ success: true, data: user });
});

module.exports = { register, login, logout, me };
