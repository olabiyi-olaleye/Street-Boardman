const AppError = require('../utils/appError');

// Usage: validate(zodSchema) as route middleware. Parses req.body against
// the schema and replaces it with the parsed (and type-coerced) result, so
// controllers can trust the shape of what they receive.
function validate(schema) {
  return function (req, res, next) {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const message = result.error.issues.map((e) => e.message).join(', ');
      const err = new AppError(message, 422);
      // Which inputs failed, so forms can mark them invalid for screen
      // readers (FEAT-091). Top-level names only: nested paths such as
      // destination.accountNumber still point at the field the user typed.
      err.fields = [...new Set(result.error.issues.map((e) => e.path.join('.')).filter(Boolean))];
      throw err;
    }
    req.body = result.data;
    next();
  };
}

module.exports = validate;
