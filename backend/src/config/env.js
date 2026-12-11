require('dotenv').config();

function getJwtSecret() {
  return process.env.JWT_SECRET || 'dev-jwt-secret-change-in-production';
}

function getJwtExpiresIn() {
  return process.env.JWT_EXPIRES_IN || '1d';
}

module.exports = {
  PORT: Number(process.env.PORT) || 5000,
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:5173',
  getJwtSecret,
  getJwtExpiresIn,
};
