// validators/department.validators.js
const { z } = require('zod');

const createDepartmentSchema = z.object({
  name: z.string().min(1, 'Department name is required').max(50),
  description: z.string().max(255).optional().or(z.literal('')),
});

const updateDepartmentSchema = createDepartmentSchema.partial();

module.exports = { createDepartmentSchema, updateDepartmentSchema };
