import { AppError } from '../utils/AppError.js';

function formatZodIssues(error) {
  return error.issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  }));
}

export function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = formatZodIssues(result.error);
      return next(
        new AppError(400, 'VALIDATION_ERROR', details[0]?.message || 'Invalid input', details)
      );
    }
    req.body = result.data;
    return next();
  };
}

export function validateQuery(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      const details = formatZodIssues(result.error);
      return next(
        new AppError(
          400,
          'VALIDATION_ERROR',
          details[0]?.message || 'Invalid query parameters',
          details
        )
      );
    }
    req.validatedQuery = result.data;
    return next();
  };
}
