/**
 * Global error handler registered last in Express.
 * Maps Mongoose and JWT errors into structured JSON without leaking stack traces
 * or raw database internals.
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  // Mongoose invalid ObjectId / type cast failure
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path || 'identifier'} format`,
    });
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: errors.join('; '),
      errors,
    });
  }

  // MongoDB duplicate key error (code 11000)
  if (err.code === 11000) {
    const keyFields = Object.keys(err.keyPattern || {});
    let message = 'Duplicate record conflict';

    if (keyFields.includes('email')) {
      message = 'An account with this email already exists';
    } else if (keyFields.includes('userId')) {
      message = 'This user account is already linked to a doctor profile';
    } else if (
      keyFields.includes('doctorId') ||
      keyFields.includes('timeSlot')
    ) {
      message = 'This time slot is already booked for the selected doctor';
    } else if (keyFields.includes('appointmentNo')) {
      message = 'Duplicate appointment number conflict, please retry';
    }

    return res.status(409).json({
      success: false,
      message,
    });
  }

  // JWT verification errors if forwarded
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token',
    });
  }

  // Malformed JSON request body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON request body',
    });
  }

  const statusCode = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
  const message =
    statusCode < 500 && err.message
      ? err.message
      : 'Internal server error';

  if (statusCode >= 500) {
    console.error('[ERROR]', err.message);
  }

  return res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = errorHandler;
