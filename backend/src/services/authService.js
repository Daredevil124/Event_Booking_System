const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/db');
const { getJwtSecret, getJwtExpiresIn } = require('../config/env');
const { ConflictError, UnauthorizedError, NotFoundError } = require('../utils/errors');
const { validateRegisterInput, validateLoginInput } = require('../utils/validators');
const { sanitizeUser } = require('../utils/serializers');

function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: getJwtExpiresIn() }
  );
}

async function register(payload) {
  const { name, email, password } = validateRegisterInput(payload);

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new ConflictError('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: 'USER',
    },
  });

  return {
    user: sanitizeUser(user),
    token: signToken(user),
  };
}

async function login(payload) {
  const { email, password } = validateLoginInput(payload);

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw new UnauthorizedError('Invalid email or password');
  }

  return {
    user: sanitizeUser(user),
    token: signToken(user),
  };
}

async function getProfile(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new NotFoundError('User not found');
  }
  return sanitizeUser(user);
}

module.exports = {
  register,
  login,
  getProfile,
};
