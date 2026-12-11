const jwt = require('jsonwebtoken');
const { getJwtSecret } = require('../config/env');
const { UnauthorizedError, ForbiddenError } = require('../utils/errors');

function authenticate(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new UnauthorizedError('Authorization token is missing'));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new UnauthorizedError('Authorization token is missing'));
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
    };
    return next();
  } catch (_err) {
    return next(new UnauthorizedError('Invalid or expired authentication token'));
  }
}

function requireAdmin(req, _res, next) {
  if (!req.user || req.user.role !== 'ADMIN') {
    return next(new ForbiddenError('Admin privileges are required for this action'));
  }
  return next();
}

module.exports = {
  authenticate,
  requireAdmin,
};
