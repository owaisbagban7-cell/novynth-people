// validators/attendance.validators.js
const { z } = require('zod');

// A date written as YYYY-MM-DD, for example 2026-12-26
const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must look like 2026-12-26');
const statusEnum = z.enum(['PRESENT', 'ABSENT', 'LATE', 'HALF_DAY', 'LEAVE']);

// ?page=1&limit=20&date=2026-12-26&employeeId=3&status=LATE
const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  date: dateString.optional(),
  employeeId: z.coerce.number().int().optional(),
  status: statusEnum.optional(),
});

// ?from=2026-12-01&to=2026-12-26
const myQuerySchema = z.object({
  from: dateString.optional(),
  to: dateString.optional(),
});

// ?date=2026-12-26 (optional)
const dateQuerySchema = z.object({
  date: dateString.optional(),
});

// Admin manually records or corrects a day for one employee
const markSchema = z.object({
  employeeId: z.number().int().positive(),
  date: dateString,
  status: statusEnum,
  checkIn: z.string().min(1).optional().nullable(),
  checkOut: z.string().min(1).optional().nullable(),
});

const updateSchema = z.object({
  status: statusEnum.optional(),
  checkIn: z.string().min(1).optional().nullable(),
  checkOut: z.string().min(1).optional().nullable(),
});

module.exports = {
  listQuerySchema,
  myQuerySchema,
  dateQuerySchema,
  markSchema,
  updateSchema,
};
