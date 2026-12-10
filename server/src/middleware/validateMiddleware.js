import { ApiError } from '../utils/apiError.js';

export function validateBody(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      }));
      return next(ApiError.badRequest(details[0]?.message || 'Invalid request payload', details));
    }
    req.validatedBody = parsed.data;
    return next();
  };
}
