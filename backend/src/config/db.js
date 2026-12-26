// config/db.js
// Creates a single shared connection to our MySQL database using Prisma.
// Prisma is the "translator" that lets our JavaScript talk to MySQL safely.

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

module.exports = prisma;
