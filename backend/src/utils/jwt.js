// utils/jwt.js
// JWT = JSON Web Token. After login we give the user a signed token.
// The token proves "this user is logged in and has role X".
// We sign it with our secret key so it cannot be faked.

const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');

function signToken(payload, expiresIn = '7d') {
  return jwt.sign(payload, jwtSecret, { expiresIn });
}

function verifyToken(token) {
  return jwt.verify(token, jwtSecret);
}

module.exports = { signToken, verifyToken };
