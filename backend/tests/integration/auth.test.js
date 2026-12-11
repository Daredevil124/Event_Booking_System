const jwt = require('jsonwebtoken');
const request = require('supertest');

jest.mock('../../src/config/db', () => ({
  user: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
  event: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
    delete: jest.fn(),
  },
  booking: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    updateMany: jest.fn(),
  },
  $transaction: jest.fn(),
}));

const bcrypt = require('bcryptjs');
const prisma = require('../../src/config/db');
const app = require('../../src/app');

describe('Auth API (/api/auth)', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = 'integration-secret';
    process.env.JWT_EXPIRES_IN = '1h';
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns 201 with token', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue({
        id: 'u-1',
        name: 'John Doe',
        email: 'john@example.com',
        passwordHash: 'hashed',
        role: 'USER',
        createdAt: new Date('2026-12-12T00:00:00Z'),
      });

      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'John Doe', email: 'john@example.com', password: 'Password123' });

      expect(res.status).toBe(201);
      expect(res.body.user).toMatchObject({
        id: 'u-1',
        name: 'John Doe',
        email: 'john@example.com',
        role: 'USER',
      });
      expect(res.body.user).not.toHaveProperty('passwordHash');
      expect(typeof res.body.token).toBe('string');
    });

    it('returns 400 for invalid payload', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'J', email: 'bad', password: '123' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it('returns 409 when email already exists', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'u-existing' });

      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'John Doe', email: 'john@example.com', password: 'Password123' });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already/i);
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in a user with valid credentials and returns 200 with JWT', async () => {
      const hash = await bcrypt.hash('Password123', 10);
      prisma.user.findUnique.mockResolvedValue({
        id: 'u-1',
        name: 'John Doe',
        email: 'john@example.com',
        passwordHash: hash,
        role: 'USER',
        createdAt: new Date('2026-12-12T00:00:00Z'),
      });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'john@example.com', password: 'Password123' });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
      const verified = jwt.verify(res.body.token, 'integration-secret');
      expect(verified.id).toBe('u-1');
    });

    it('returns 401 for wrong password', async () => {
      const hash = await bcrypt.hash('Password123', 10);
      prisma.user.findUnique.mockResolvedValue({
        id: 'u-1',
        name: 'John Doe',
        email: 'john@example.com',
        passwordHash: hash,
        role: 'USER',
      });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'john@example.com', password: 'WrongPassword' });

      expect(res.status).toBe(401);
      expect(res.body.error).toBeDefined();
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns 401 when Authorization header is missing', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });

    it('returns current user when valid Bearer token is provided', async () => {
      const token = jwt.sign({ id: 'u-1', email: 'john@example.com', role: 'USER' }, 'integration-secret');
      prisma.user.findUnique.mockResolvedValue({
        id: 'u-1',
        name: 'John Doe',
        email: 'john@example.com',
        role: 'USER',
        createdAt: new Date('2026-12-12T00:00:00Z'),
      });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.user).toMatchObject({ id: 'u-1', email: 'john@example.com', role: 'USER' });
    });
  });
});
