const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

jest.mock('../../src/config/db', () => ({
  user: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
}));

const prisma = require('../../src/config/db');
const authService = require('../../src/services/authService');

describe('authService', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = 'test-secret';
    process.env.JWT_EXPIRES_IN = '1h';
  });

  describe('register', () => {
    it('hashes password, creates USER account, and returns sanitized user and JWT', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue({
        id: 'user-1',
        name: 'Alice',
        email: 'alice@example.com',
        passwordHash: 'hashed',
        role: 'USER',
        createdAt: new Date('2026-12-12T00:00:00Z'),
      });

      const result = await authService.register({
        name: 'Alice',
        email: 'Alice@Example.com',
        password: 'Password123',
      });

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'alice@example.com' },
      });
      expect(prisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            name: 'Alice',
            email: 'alice@example.com',
            role: 'USER',
          }),
        })
      );
      expect(result.user).not.toHaveProperty('passwordHash');
      expect(result.user.role).toBe('USER');

      const decoded = jwt.verify(result.token, 'test-secret');
      expect(decoded).toMatchObject({ id: 'user-1', email: 'alice@example.com', role: 'USER' });
    });

    it('rejects duplicate email with ConflictError (409)', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 'existing' });

      await expect(
        authService.register({
          name: 'Alice',
          email: 'alice@example.com',
          password: 'Password123',
        })
      ).rejects.toMatchObject({ statusCode: 409 });
    });
  });

  describe('login', () => {
    it('verifies password and returns user without hash plus JWT token', async () => {
      const passwordHash = await bcrypt.hash('Password123', 10);
      prisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        name: 'Alice',
        email: 'alice@example.com',
        passwordHash,
        role: 'ADMIN',
        createdAt: new Date(),
      });

      const result = await authService.login({
        email: 'alice@example.com',
        password: 'Password123',
      });

      expect(result.user).toEqual({
        id: 'user-1',
        name: 'Alice',
        email: 'alice@example.com',
        role: 'ADMIN',
        createdAt: expect.any(Date),
      });
      expect(typeof result.token).toBe('string');
    });

    it('rejects unknown email or wrong password with UnauthorizedError (401)', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        authService.login({ email: 'nobody@example.com', password: 'Password123' })
      ).rejects.toMatchObject({ statusCode: 401 });

      const passwordHash = await bcrypt.hash('CorrectPass', 10);
      prisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'alice@example.com',
        passwordHash,
        role: 'USER',
      });

      await expect(
        authService.login({ email: 'alice@example.com', password: 'WrongPass' })
      ).rejects.toMatchObject({ statusCode: 401 });
    });
  });
});
