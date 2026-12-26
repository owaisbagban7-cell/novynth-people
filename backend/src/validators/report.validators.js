// validators/report.validators.js
const { z } = require('zod');

const dateKey = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the date format YYYY-MM-DD')
  .refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid date');

// ?from=2027-01-01&to=2027-01-31&departmentId=2&format=csv
const reportQuerySchema = z
  .object({
    from: dateKey,
    to: dateKey,
    departmentId: z.coerce.number().int().positive().optional(),
    format: z.enum(['json', 'csv']).default('json'),
  })
  .refine((d) => d.from <= d.to, { message: 'The end date must be after the start date', path: ['to'] })
  .refine((d) => (Date.parse(d.to) - Date.parse(d.from)) / 86400000 <= 366, {
    message: 'The range can be at most one year',
    path: ['to'],
  });

module.exports = { reportQuerySchema };
