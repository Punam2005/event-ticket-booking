const { ValidationError } = require('../domain/errors');

/** Converts zod issues into a flat, client-friendly list. */
const toFieldErrors = (issues) =>
  issues.map((issue) => ({ field: issue.path.join('.') || '(root)', message: issue.message }));

/**
 * Validates request parts against zod schemas.
 * Parsed (coerced, trimmed) values are exposed on `req.validated` so
 * controllers never touch raw input.
 *
 * @param {{ body?: import('zod').ZodTypeAny, query?: import('zod').ZodTypeAny, params?: import('zod').ZodTypeAny }} schemas
 */
const validate = (schemas) => (req, _res, next) => {
  const validated = {};
  const errors = [];

  for (const part of ['params', 'query', 'body']) {
    if (!schemas[part]) continue;
    const result = schemas[part].safeParse(req[part] ?? {});
    if (result.success) validated[part] = result.data;
    else errors.push(...toFieldErrors(result.error.issues));
  }

  if (errors.length > 0) return next(new ValidationError('Validation failed', errors));
  req.validated = validated;
  return next();
};

module.exports = validate;
