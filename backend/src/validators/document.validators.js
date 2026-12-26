// validators/document.validators.js
const { z } = require('zod');

const CATEGORIES = ['CONTRACT', 'IDENTITY', 'CERTIFICATE', 'POLICY', 'OFFER_LETTER', 'OTHER'];
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

// ?page=1&limit=20&category=POLICY&employeeId=3&status=ACTIVE
const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  category: z.enum(CATEGORIES).optional(),
  employeeId: z.coerce.number().int().positive().optional(),
  status: z.enum(['ACTIVE', 'ARCHIVED', 'all']).optional(),
});

// Upload: the file is sent as base64 text inside JSON
const uploadSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(150),
  category: z.enum(CATEGORIES),
  // null or missing = company-wide document
  employeeId: z.coerce.number().int().positive().nullable().optional(),
  fileName: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .refine((n) => /\.(pdf|png|jpe?g)$/i.test(n), 'Only PDF, PNG or JPG files are allowed'),
  mimeType: z.enum(['application/pdf', 'image/png', 'image/jpeg'], {
    errorMap: () => ({ message: 'Only PDF, PNG or JPG files are allowed' }),
  }),
  contentBase64: z.string().min(1, 'The file is empty'),
});

const updateSchema = z
  .object({
    title: z.string().trim().min(2).max(150),
    category: z.enum(CATEGORIES),
    archived: z.boolean(),
  })
  .partial();

module.exports = { listQuerySchema, uploadSchema, updateSchema, MAX_FILE_BYTES };
