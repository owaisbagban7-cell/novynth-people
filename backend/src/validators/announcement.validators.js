// validators/announcement.validators.js
// Checks announcement data before it reaches the service.
const { z } = require('zod');

const isDate = (v) => !Number.isNaN(Date.parse(v));

// ?page=1&limit=20&status=active
const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['all', 'active', 'scheduled', 'expired', 'archived']).optional(),
});

const fields = {
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(150, 'Title is too long'),
  body: z.string().trim().min(5, 'Message must be at least 5 characters').max(5000, 'Message is too long'),
  audience: z.enum(['ALL', 'DEPARTMENTS']),
  departmentIds: z.array(z.coerce.number().int().positive()).max(50),
  publishAt: z.string().refine(isDate, 'Invalid publish date'),
  expiresAt: z.string().refine(isDate, 'Invalid expiry date').nullable(),
  archived: z.boolean(),
};

// Create: title, body and audience are required. Departments are required for DEPARTMENTS.
const createSchema = z
  .object({
    title: fields.title,
    body: fields.body,
    audience: fields.audience,
    departmentIds: fields.departmentIds.default([]),
    publishAt: fields.publishAt.optional(),
    expiresAt: fields.expiresAt.optional(),
  })
  .superRefine((d, ctx) => {
    if (d.audience === 'DEPARTMENTS' && d.departmentIds.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['departmentIds'], message: 'Choose at least one department' });
    }
    if (d.expiresAt && d.publishAt && Date.parse(d.expiresAt) <= Date.parse(d.publishAt)) {
      ctx.addIssue({ code: 'custom', path: ['expiresAt'], message: 'Expiry must be after the publish date' });
    }
  });

// Update: every field optional. Date and department rules are checked in the service.
const updateSchema = z.object(fields).partial();

module.exports = { listQuerySchema, createSchema, updateSchema };
