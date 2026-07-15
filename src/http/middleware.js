/** Centralizes request identity, validation, 404s, and safe errors; it never exposes production stacks. */
import { randomUUID } from 'node:crypto';
import { AppError, ValidationError } from '../domain/errors.js';

export function requestId(request, response, next) {
  request.id = request.get('x-request-id')?.slice(0, 100) || randomUUID();
  response.set('x-request-id', request.id);
  next();
}
export const validateBody = (schema) => (request, _response, next) => {
  const result = schema.safeParse(request.body);
  if (!result.success)
    return next(new ValidationError('The request body is invalid.', result.error.issues));
  request.body = result.data;
  next();
};
export function notFound(request, _response, next) {
  next(
    new AppError(`Route ${request.method} ${request.path} was not found.`, {
      code: 'ROUTE_NOT_FOUND',
      status: 404
    })
  );
}
export function errorHandler(error, request, response, _next) {
  const known = error instanceof AppError;
  const status = known ? error.status : 500;
  request.log?.[status >= 500 ? 'error' : 'warn'](
    { err: error, requestId: request.id },
    'request failed'
  );
  response.status(status).json({
    error: {
      code: known ? error.code : 'INTERNAL_ERROR',
      message: known ? error.message : 'An unexpected error occurred.',
      ...(known && error.details ? { details: error.details } : {}),
      requestId: request.id
    }
  });
}
