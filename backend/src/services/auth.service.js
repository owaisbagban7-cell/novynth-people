// services/auth.service.js
// The "brain" of authentication: create users, check passwords, issue tokens.

const prisma = require('../config/db');
const { hashPassword, comparePassword } = require('../utils/password');
const ApiError = require('../utils/apiError');
const { signToken } = require('../utils/jwt');

function sanitize(user) {
  // Never return the password hash to the client.
  const { passwordHash, ...safe } = user;
  return safe;
}

async function registerUser(data) {
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    throw new ApiError(409, 'A user with this email already exists.');
  }

  const passwordHash = await hashPassword(data.password);
  const user = await prisma.user.create({
    data: {
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email.toLowerCase(),
      passwordHash,
      role: 'EMPLOYEE', // always EMPLOYEE; admin roles cannot be chosen at sign-up
    },
  });

  const token = signToken({ id: user.id, role: user.role, email: user.email, employeeId: user.employeeId });
  return { user: sanitize(user), token };
}

async function loginUser(email, password) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isMatch = await comparePassword(password, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = signToken({ id: user.id, role: user.role, email: user.email, employeeId: user.employeeId });
  return { user: sanitize(user), token };
}

async function getCurrentUser(id) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new ApiError(404, 'User not found.');
  return sanitize(user);
}

module.exports = { registerUser, loginUser, getCurrentUser };
