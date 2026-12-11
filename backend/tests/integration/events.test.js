const jwt = require('jsonwebtoken');
const request = require('supertest');

jest.mock('../../src/config/db', () => ({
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
  $transaction: jest.fn(),
}));

const prisma = require('../../src/config/db');
const app = require('../../src/app');

describe('Events API (/api/events)', () => {
  let adminToken;
  let userToken;
  const futureDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
  const sampleEvent = {
    id: 'evt-1',
    eventCode: 'EVT-001',
    name: 'Tech Conference',
    venue: 'Expo Center',
    category: 'conference',
    dateTime: futureDate,
    ticketPrice: '120.00',
    seatsAvailable: 150,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    process.env.JWT_SECRET = 'integration-secret';
    adminToken = jwt.sign({ id: 'admin-1', email: 'admin@test.com', role: 'ADMIN' }, 'integration-secret');
    userToken = jwt.sign({ id: 'user-1', email: 'user@test.com', role: 'USER' }, 'integration-secret');
  });

  it('rejects unauthenticated access to GET /api/events with 401', async () => {
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(401);
  });

  it('allows authenticated user to list upcoming events', async () => {
    prisma.event.findMany.mockResolvedValue([sampleEvent]);

    const res = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.events).toHaveLength(1);
    expect(res.body.events[0].ticketPrice).toBe(120);
  });

  it('allows authenticated user to search events', async () => {
    prisma.event.findMany.mockResolvedValue([sampleEvent]);

    const res = await request(app)
      .get('/api/events/search?category=conference&minPrice=50&maxPrice=200')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.events).toHaveLength(1);
  });

  it('forbids non-admin users from creating, updating, or deleting events (403)', async () => {
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        eventCode: 'EVT-001',
        name: 'Tech Conference',
        venue: 'Expo Center',
        category: 'conference',
        dateTime: futureDate.toISOString(),
        ticketPrice: 120,
        seatsAvailable: 150,
      });
    expect(createRes.status).toBe(403);

    const updateRes = await request(app)
      .put('/api/events/evt-1')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Updated' });
    expect(updateRes.status).toBe(403);

    const deleteRes = await request(app)
      .delete('/api/events/evt-1')
      .set('Authorization', `Bearer ${userToken}`);
    expect(deleteRes.status).toBe(403);
  });

  it('allows admin to create an event and rejects duplicate eventCode with 409', async () => {
    prisma.event.findUnique.mockResolvedValueOnce(null);
    prisma.event.create.mockResolvedValueOnce(sampleEvent);

    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-001',
        name: 'Tech Conference',
        venue: 'Expo Center',
        category: 'conference',
        dateTime: futureDate.toISOString(),
        ticketPrice: 120,
        seatsAvailable: 150,
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.event.eventCode).toBe('EVT-001');

    prisma.event.findUnique.mockResolvedValueOnce(sampleEvent);
    const dupRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-001',
        name: 'Duplicate',
        venue: 'Expo Center',
        category: 'conference',
        dateTime: futureDate.toISOString(),
        ticketPrice: 120,
        seatsAvailable: 50,
      });

    expect(dupRes.status).toBe(409);
  });

  it('allows admin to update and delete an event', async () => {
    prisma.event.findUnique.mockResolvedValue(sampleEvent);
    prisma.event.update.mockResolvedValue({ ...sampleEvent, name: 'Updated Conference' });

    const putRes = await request(app)
      .put('/api/events/evt-1')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated Conference' });

    expect(putRes.status).toBe(200);
    expect(putRes.body.event.name).toBe('Updated Conference');

    prisma.event.delete.mockResolvedValue(sampleEvent);
    const delRes = await request(app)
      .delete('/api/events/evt-1')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(delRes.status).toBe(200);
  });
});
