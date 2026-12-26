// services/auditLog.service.js
// Reads the security history (who did what, and when) for the Audit Log page.

const prisma = require('../config/db');

async function listAuditLogs(query) {
  const where = {};
  if (query.action) where.action = query.action;
  if (query.entity) where.entity = query.entity;

  const skip = (query.page - 1) * query.limit;
  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      skip,
      take: query.limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { firstName: true, lastName: true, email: true, role: true } },
      },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return {
    logs,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

module.exports = { listAuditLogs };
