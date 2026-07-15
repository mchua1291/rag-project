/** Defines safe application errors; raw provider and programming errors stay behind this boundary. */
export class AppError extends Error {
  /** @param {string} message @param {{code?:string,status?:number,details?:unknown,cause?:unknown,retryable?:boolean}} options */
  constructor(
    message,
    { code = 'INTERNAL_ERROR', status = 500, details, cause, retryable = false } = {}
  ) {
    super(message, { cause });
    this.name = new.target.name;
    this.code = code;
    this.status = status;
    this.details = details;
    this.retryable = retryable;
  }
}
export class ConfigurationError extends AppError {
  /** @param {string} message @param {unknown} [details] */
  constructor(message, details) {
    super(message, { code: 'CONFIGURATION_ERROR', status: 500, details });
  }
}
export class ValidationError extends AppError {
  /** @param {string} message @param {unknown} [details] */
  constructor(message = 'The request is invalid.', details) {
    super(message, { code: 'VALIDATION_ERROR', status: 400, details });
  }
}
export class NotFoundError extends AppError {
  constructor(message = 'Resource not found.') {
    super(message, { code: 'NOT_FOUND', status: 404 });
  }
}
export class VectorDimensionError extends AppError {
  /** @param {number} expected @param {number} actual */
  constructor(expected, actual) {
    super(`Vector has ${actual} dimensions; expected ${expected}.`, {
      code: 'VECTOR_DIMENSION_MISMATCH',
      status: 400,
      details: { expected, actual }
    });
  }
}
export class ProviderError extends AppError {
  /** @param {string} message @param {{code?:string,status?:number,details?:unknown,cause?:unknown,retryable?:boolean}} options */
  constructor(message, options = {}) {
    super(message, { code: 'PROVIDER_ERROR', status: 502, ...options });
  }
}
export class CitationError extends AppError {
  /** @param {string[]} ids */
  constructor(ids) {
    super('The generator returned citations outside the supplied context.', {
      code: 'INVALID_GENERATED_CITATION',
      status: 502,
      details: { invalidChunkIds: ids }
    });
  }
}
