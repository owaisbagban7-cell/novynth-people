// validators/employee.validators.js
// Zod rules for creating, updating, and listing employees.

const { z } = require('zod');

const employmentTypeEnum = z.enum(['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERN']);
const employmentStatusEnum = z.enum(['ACTIVE', 'PROBATION', 'ON_LEAVE', 'TERMINATED']);
const workLocationEnum = z.enum(['ON_SITE', 'REMOTE', 'HYBRID']);

const createEmployeeSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(50),
  lastName: z.string().min(1, 'Last name is required').max(50),
  email: z.string().email('Invalid email address'),
  phone: z
    .string()
    .min(7, 'Phone number is too short')
    .max(20)
    .regex(/^[0-9+\s-]+$/, 'Phone can only contain digits, +, - and spaces'),
  departmentId: z.number().int().positive('Department is required'),
  jobTitle: z.string().min(1, 'Job title is required').max(100),
  employmentType: employmentTypeEnum,
  joiningDate: z.string().refine((s) => !isNaN(Date.parse(s)), 'Invalid date'),
  employmentStatus: employmentStatusEnum.default('ACTIVE'),
  workLocation: workLocationEnum.default('ON_SITE'),
  profileImage: z.string().url().optional().or(z.literal('')),
});

// For updates, every field is optional (partial).
const updateEmployeeSchema = createEmployeeSchema.partial();

// Query string rules for the list/search endpoint.
const listQuerySchema = z.object({
  search: z.string().optional(),
  departmentId: z.coerce.number().int().positive().optional(),
  employmentStatus: employmentStatusEnum.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  sortBy: z.enum(['firstName', 'lastName', 'joiningDate', 'createdAt', 'employmentStatus']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

module.exports = { createEmployeeSchema, updateEmployeeSchema, listQuerySchema };
