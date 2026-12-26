// routes/health.routes.js
// A simple "are you alive?" endpoint. Useful to confirm the server + DB work.

const express = require('express');
const router = express.Router();
const prisma = require('../config/db');

router.get('/', async (req, res) => {
  let database = 'disconnected';
  try {
    await prisma.$queryRaw`SELECT 1`;
    database = 'connected';
  } catch (e) {
    database = 'disconnected';
  }

  res.json({
    success: true,
    message: 'NOVYNTH PEOPLE API is running',
    database,
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
