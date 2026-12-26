// middleware/validate.js
// Validates incoming data using a Zod schema before it reaches our logic.
// `part` is which part to validate: 'body', 'query', or 'params'.

const validate = (schema, part = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[part]);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: result.error.flatten(),
    });
  }

  // Replace with the cleaned/coerced values.
  req[part] = result.data;
  next();
};

module.exports = validate;
