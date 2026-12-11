const jwt = require('jsonwebtoken');
const { authenticate, requireAdmin } = require('../../src/middleware/authMiddleware');
const { errorHandler, notFoundHandler } = require('../../src/middleware/errorMiddleware');
const { BadRequestError } = require('../../src/utils/errors');

describe('authMiddleware', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = 'middleware-secret';
  });

  it('rejects requests without Bearer token', () => {
    const req = { headers: {} };
    const next = jest.fn();

    authenticate(req, {}, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
  });

  it('rejects invalid token', () => {
    const req = { headers: { authorization: 'Bearer invalid.jwt.token' } };
    const next = jest.fn();

    authenticate(req, {}, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
  });

  it('attaches req.user for valid token', () => {
    const token = jwt.sign({ id: 'u1', email: 'a@b.com', role: 'USER' }, 'middleware-secret');
    const req = { headers: { authorization: `Bearer ${token}` } };
    const next = jest.fn();

    authenticate(req, {}, next);

    expect(req.user).toEqual({ id: 'u1', email: 'a@b.com', role: 'USER' });
    expect(next).toHaveBeenCalledWith();
  });

  it('requireAdmin allows ADMIN and blocks USER with 403', () => {
    const adminNext = jest.fn();
    requireAdmin({ user: { role: 'ADMIN' } }, {}, adminNext);
    expect(adminNext).toHaveBeenCalledWith();

    const userNext = jest.fn();
    requireAdmin({ user: { role: 'USER' } }, {}, userNext);
    expect(userNext).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403 }));
  });
});

describe('errorMiddleware', () => {
  function mockRes() {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
  }

  it('formats AppError status and message', () => {
    const res = mockRes();
    errorHandler(new BadRequestError('Bad payload'), {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: 'Bad payload' });
  });

  it('maps Prisma P2002 to 409 Conflict', () => {
    const res = mockRes();
    errorHandler({ code: 'P2002' }, {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(409);
  });

  it('maps Prisma P2025 to 404 Not Found', () => {
    const res = mockRes();
    errorHandler({ code: 'P2025' }, {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('notFoundHandler forwards 404 NotFoundError', () => {
    const next = jest.fn();
    notFoundHandler({ method: 'GET', originalUrl: '/api/unknown' }, {}, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 404 }));
  });
});
