import { badRequest } from '../utils/errors.js';

export function validateBody(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(
        badRequest('Validation failed', 'VALIDATION_ERROR', parsed.error.flatten().fieldErrors)
      );
    }
    req.validatedBody = parsed.data;
    next();
  };
}

export function validateQuery(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      return next(
        badRequest('Invalid query parameters', 'VALIDATION_ERROR', parsed.error.flatten().fieldErrors)
      );
    }
    req.validatedQuery = parsed.data;
    next();
  };
}
