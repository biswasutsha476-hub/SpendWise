export class AppError extends Error {
  constructor(message, statusCode = 400, code = 'BAD_REQUEST', details = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export const errorHandler = (err, req, res, _next) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      code: err.code,
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  if (err?.name === 'ZodError') {
    const firstIssue = err.issues?.[0];
    return res.status(400).json({
      success: false,
      code: 'VALIDATION_ERROR',
      message: firstIssue?.message || 'Invalid request input',
      details: err.issues,
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({
      success: false,
      code: 'INVALID_ID',
      message: 'Invalid resource identifier.',
    });
  }

  if (err?.code === 11000) {
    const key = Object.keys(err.keyPattern || {})[0] || 'record';
    return res.status(409).json({
      success: false,
      code: 'DUPLICATE_ENTRY',
      message: `A ${key} with this value already exists.`,
    });
  }

  console.error('[Error]', err);
  return res.status(err?.statusCode || 500).json({
    success: false,
    code: 'INTERNAL_ERROR',
    message: process.env.NODE_ENV === 'production' ? 'Something went wrong on the server.' : err?.message || 'Internal Server Error',
  });
};
