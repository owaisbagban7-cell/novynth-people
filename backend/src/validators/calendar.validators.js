// validators/calendar.validators.js
const { z } = require('zod');

const dateKey = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the date format YYYY-MM-DD')
  .refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid date');

// ?from=2027-01-01&to=2027-01-31
const rangeQuerySchema = z
  .object({
    from: dateKey,
    to: dateKey,
    departmentId: z.coerce.number().int().positive().optional(),
  })
  .refine((d) => d.from <= d.to, { message: 'The end date must be after the start date', path: ['to'] })
  .refine((d) => {
    const days = (Date.parse(d.to) - Date.parse(d.from)) / 86400000;
    return days <= 366;
  }, { message: 'The range can be at most one year', path: ['to'] });

const createHolidaySchema = z.object({
  date: dateKey,
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100, 'Name is too long'),
});

module.exports = { rangeQuerySchema, createHolidaySchema };
