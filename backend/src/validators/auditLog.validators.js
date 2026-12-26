// validators/auditLog.validators.js
const { z } = require('zod');

// ?page=1&limit=20&action=LOGIN&entity=Employee
const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  action: z.string().max(30).optional(),
  entity: z.string().max(30).optional(),
});

module.exports = { listQuerySchema };
