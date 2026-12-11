const { AppError, NotFoundError } = require('../utils/errors');

function notFoundHandler(req, _res, next) {
  next(new NotFoundError(`Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }

  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request body' });
  }

  if (err && err.code === 'P2002') {
    return res.status(409).json({ error: 'A record with this unique value already exists' });
  }

  if (err && err.code === 'P2025') {
    return res.status(404).json({ error: 'Requested record was not found' });
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('Unhandled error:', err);
  }

  return res.status(500).json({ error: 'Internal server error' });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
