// validators/employeeCsv.validators.js
const { z } = require('zod');

// The CSV file's text is sent inside a JSON body as { "csv": "..." }
const importSchema = z.object({
  csv: z.string().min(1, 'CSV text is required').max(1000000, 'CSV file is too large'),
});

module.exports = { importSchema };
