// utils/password.js
// bcryptjs hashes passwords so we NEVER store them as plain text.
// "Hashing" means turning "mypassword123" into a scrambled string that
// cannot be reversed. We only ever compare hashes.

const bcrypt = require('bcryptjs');
const SALT_ROUNDS = 10;

async function hashPassword(plainTextPassword) {
  return bcrypt.hash(plainTextPassword, SALT_ROUNDS);
}

async function comparePassword(plainTextPassword, hashedPassword) {
  return bcrypt.compare(plainTextPassword, hashedPassword);
}

module.exports = { hashPassword, comparePassword };
