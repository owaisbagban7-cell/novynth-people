// validators/auth.validators.js
// Zod schemas that describe EXACTLY what a valid register/login request looks like.

const { z } = require('zod');

const registerSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(50),
  lastName: z.string().min(1, 'Last name is required').max(50),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  // Public sign-up can never choose a role. Admin roles are assigned by the team, not by visitors.
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

module.exports = { registerSchema, loginSchema };
