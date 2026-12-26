// validators/leave.validators.js
const { z } = require('zod');

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must look like 2026-12-26');

// Employee applies for leave. The end date can't come before the start date.
const applySchema = z
  .object({
    leaveType: z.enum(['ANNUAL', 'SICK', 'PERSONAL', 'MATERNITY', 'UNPAID']),
    startDate: dateString,
    endDate: dateString,
    reason: z.string().max(500).optional().nullable(),
  })
  .refine((d) => d.endDate >= d.startDate, {
    message: 'End date cannot be before start date',
    path: ['endDate'],
  });

// Admin approves or rejects a request
const decisionSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  comment: z.string().max(300).optional().nullable(),
});

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
  employeeId: z.coerce.number().int().optional(),
});

const myQuerySchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
});

module.exports = { applySchema, decisionSchema, listQuerySchema, myQuerySchema };
