// validators/notification.validators.js
const { z } = require('zod');

// ?page=1&limit=20&unread=true
const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  unread: z.enum(['true', 'false']).optional(),
});

module.exports = { listQuerySchema };
