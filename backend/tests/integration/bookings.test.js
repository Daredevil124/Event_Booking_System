const jwt = require('jsonwebtoken');
const request = require('supertest');

jest.mock('../../src/config/db', () => {
  const mockTx = {
    event: {
      findUnique: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    booking: {
      findUnique: jest.fn(),
      create: jest.fn(),
      updateMany: jest.fn(),
    },
  };

  return {
    user: { findUnique: jest.fn(), create: jest.fn() },
    event: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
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
    $transaction: jest.fn(async (cb) => cb(mockTx)),
    __mockTx: mockTx,
  };
});

const prisma = require('../../src/config/db');
const app = require('../../src/app');

describe('Bookings API (/api/events/:id/book, /add-seats, /api/bookings)', () => {
  let adminToken;
  let userToken;
  let otherUserToken;
  const futureDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
  const sampleEvent = {
    id: 'evt-1',
    eventCode: 'EVT-001',
    name: 'Live Concert',
    venue: 'City Hall',
    category: 'concert',
    dateTime: futureDate,
    ticketPrice: '80.00',
    seatsAvailable: 20,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    process.env.JWT_SECRET = 'integration-secret';
    adminToken = jwt.sign({ id: 'admin-1', email: 'admin@test.com', role: 'ADMIN' }, 'integration-secret');
    userToken = jwt.sign({ id: 'user-1', email: 'user@test.com', role: 'USER' }, 'integration-secret');
    otherUserToken = jwt.sign({ id: 'user-2', email: 'user2@test.com', role: 'USER' }, 'integration-secret');
    prisma.$transaction.mockImplementation(async (cb) => cb(prisma.__mockTx));
  });

  it('POST /api/events/:id/book books tickets for an authenticated user', async () => {
    prisma.__mockTx.event.findUnique.mockResolvedValue(sampleEvent);
    prisma.__mockTx.event.updateMany.mockResolvedValue({ count: 1 });
    prisma.__mockTx.booking.create.mockResolvedValue({
      id: 'bk-1',
      userId: 'user-1',
      eventId: 'evt-1',
      tickets: 2,
      totalPrice: '160.00',
      status: 'CONFIRMED',
      bookedAt: new Date(),
      event: { ...sampleEvent, seatsAvailable: 18 },
    });

    const res = await request(app)
      .post('/api/events/evt-1/book')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(res.status).toBe(201);
    expect(res.body.booking.tickets).toBe(2);
    expect(res.body.booking.totalPrice).toBe(160);
    expect(res.body.booking.status).toBe('confirmed');
  });

  it('POST /api/events/:id/book rejects invalid ticket count with 400', async () => {
    const res = await request(app)
      .post('/api/events/evt-1/book')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 0 });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it('POST /api/events/:id/add-seats allows Admin and forbids regular user', async () => {
    const forbiddenRes = await request(app)
      .post('/api/events/evt-1/add-seats')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 50 });
    expect(forbiddenRes.status).toBe(403);

    prisma.event.findUnique.mockResolvedValue(sampleEvent);
    prisma.event.update.mockResolvedValue({ ...sampleEvent, seatsAvailable: 70 });

    const okRes = await request(app)
      .post('/api/events/evt-1/add-seats')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(okRes.status).toBe(200);
    expect(okRes.body.event.seatsAvailable).toBe(70);
  });

  it('GET /api/bookings/me returns the logged-in user bookings', async () => {
    prisma.booking.findMany.mockResolvedValue([
      {
        id: 'bk-1',
        userId: 'user-1',
        eventId: 'evt-1',
        tickets: 2,
        totalPrice: '160.00',
        status: 'CONFIRMED',
        bookedAt: new Date(),
        event: sampleEvent,
      },
    ]);

    const res = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.bookings).toHaveLength(1);
    expect(res.body.bookings[0].event.name).toBe('Live Concert');
  });

  it('POST /api/bookings/:id/cancel enforces ownership and cancels booking', async () => {
    prisma.__mockTx.booking.findUnique.mockResolvedValue({
      id: 'bk-1',
      userId: 'user-1',
      eventId: 'evt-1',
      tickets: 2,
      totalPrice: '160.00',
      status: 'CONFIRMED',
      bookedAt: new Date(),
      event: sampleEvent,
    });

    const forbidden = await request(app)
      .post('/api/bookings/bk-1/cancel')
      .set('Authorization', `Bearer ${otherUserToken}`);
    expect(forbidden.status).toBe(403);

    prisma.__mockTx.booking.updateMany.mockResolvedValue({ count: 1 });
    prisma.__mockTx.event.update.mockResolvedValue({ ...sampleEvent, seatsAvailable: 22 });

    const cancelled = await request(app)
      .post('/api/bookings/bk-1/cancel')
      .set('Authorization', `Bearer ${userToken}`);

    expect(cancelled.status).toBe(200);
    expect(cancelled.body.booking.status).toBe('cancelled');
  });
});
