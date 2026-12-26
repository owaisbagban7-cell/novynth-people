// services/audit.service.js
// Keeps a security diary of important actions (login, logout, edits, deletes).
// Wrapped in try/catch so a failed audit log never breaks the main action.

const prisma = require('../config/db');

async function logAction({
  userId = null,
  action,
  entity,
  entityId = null,
  description = null,
  ipAddress = null,
}) {
  try {
    await prisma.auditLog.create({
      data: { userId, action, entity, entityId, description, ipAddress },
    });
  } catch (e) {
    console.error('Audit log failed:', e.message);
  }
}

module.exports = { logAction };
