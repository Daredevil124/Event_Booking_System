jest.mock('../../src/config/db', () => ({
  event: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
}));

const prisma = require('../../src/config/db');
const eventService = require('../../src/services/eventService');

describe('eventService', () => {
  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const sampleDbEvent = {
    id: 'evt-1',
    eventCode: 'CON-101',
    name: 'Rock Fest',
    venue: 'Main Stadium',
    category: 'concert',
    dateTime: futureDate,
    ticketPrice: '99.50',
    seatsAvailable: 200,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  describe('createEvent', () => {
    it('creates a new event when eventCode is unique', async () => {
      prisma.event.findUnique.mockResolvedValue(null);
      prisma.event.create.mockResolvedValue(sampleDbEvent);

      const result = await eventService.createEvent({
        eventCode: 'CON-101',
        name: 'Rock Fest',
        venue: 'Main Stadium',
        category: 'Concert',
        dateTime: futureDate.toISOString(),
        ticketPrice: 99.5,
        seatsAvailable: 200,
      });

      expect(prisma.event.create).toHaveBeenCalled();
      expect(result.ticketPrice).toBe(99.5);
      expect(result.eventCode).toBe('CON-101');
    });

    it('rejects duplicate eventCode with ConflictError (409)', async () => {
      prisma.event.findUnique.mockResolvedValue(sampleDbEvent);

      await expect(
        eventService.createEvent({
          eventCode: 'CON-101',
          name: 'Another Event',
          venue: 'Other Venue',
          category: 'concert',
          dateTime: futureDate.toISOString(),
          ticketPrice: 50,
          seatsAvailable: 100,
        })
      ).rejects.toMatchObject({ statusCode: 409 });

      expect(prisma.event.create).not.toHaveBeenCalled();
    });
  });

  describe('listUpcomingEvents', () => {
    it('returns upcoming events ordered by dateTime asc', async () => {
      prisma.event.findMany.mockResolvedValue([sampleDbEvent]);

      const events = await eventService.listUpcomingEvents();

      expect(prisma.event.findMany).toHaveBeenCalledWith({
        where: { dateTime: { gt: expect.any(Date) } },
        orderBy: { dateTime: 'asc' },
      });
      expect(events).toHaveLength(1);
      expect(events[0].ticketPrice).toBe(99.5);
    });
  });

  describe('searchEvents', () => {
    it('filters by name, venue, category, date range, and price range', async () => {
      prisma.event.findMany.mockResolvedValue([sampleDbEvent]);

      const results = await eventService.searchEvents({
        name: 'Rock',
        venue: 'Stadium',
        category: 'concert',
        startDate: '2026-01-01',
        endDate: '2028-01-01',
        minPrice: '20',
        maxPrice: '150',
      });

      expect(prisma.event.findMany).toHaveBeenCalledWith({
        where: expect.objectContaining({
          name: { contains: 'Rock', mode: 'insensitive' },
          venue: { contains: 'Stadium', mode: 'insensitive' },
          category: { contains: 'concert', mode: 'insensitive' },
          dateTime: {
            gte: expect.any(Date),
            lte: expect.any(Date),
          },
          ticketPrice: {
            gte: 20,
            lte: 150,
          },
        }),
        orderBy: { dateTime: 'asc' },
      });
      expect(results).toHaveLength(1);
    });

    it('throws BadRequestError if minPrice > maxPrice or invalid dates', async () => {
      await expect(
        eventService.searchEvents({ minPrice: '100', maxPrice: '50' })
      ).rejects.toMatchObject({ statusCode: 400 });

      await expect(
        eventService.searchEvents({ startDate: 'not-a-date' })
      ).rejects.toMatchObject({ statusCode: 400 });

      await expect(
        eventService.searchEvents({ startDate: '2027-05-10', endDate: '2027-05-01' })
      ).rejects.toMatchObject({ statusCode: 400 });
    });
  });

  describe('updateEvent', () => {
    it('rejects update when event does not exist', async () => {
      prisma.event.findUnique.mockResolvedValue(null);

      await expect(
        eventService.updateEvent('missing-id', { name: 'New Name' })
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    it('rejects duplicate eventCode belonging to another event', async () => {
      prisma.event.findUnique
        .mockResolvedValueOnce(sampleDbEvent) // existing event by id
        .mockResolvedValueOnce({ ...sampleDbEvent, id: 'evt-other', eventCode: 'DUP-1' }); // conflict

      await expect(
        eventService.updateEvent('evt-1', { eventCode: 'DUP-1' })
      ).rejects.toMatchObject({ statusCode: 409 });
    });

    it('allows updating event including keeping its own eventCode', async () => {
      prisma.event.findUnique
        .mockResolvedValueOnce(sampleDbEvent)
        .mockResolvedValueOnce(sampleDbEvent);
      prisma.event.update.mockResolvedValue({ ...sampleDbEvent, name: 'Rock Fest II' });

      const updated = await eventService.updateEvent('evt-1', {
        eventCode: 'CON-101',
        name: 'Rock Fest II',
      });

      expect(updated.name).toBe('Rock Fest II');
    });
  });

  describe('deleteEvent', () => {
    it('throws NotFoundError if event does not exist', async () => {
      prisma.event.findUnique.mockResolvedValue(null);

      await expect(eventService.deleteEvent('evt-missing')).rejects.toMatchObject({
        statusCode: 404,
      });
    });

    it('deletes existing event', async () => {
      prisma.event.findUnique.mockResolvedValue(sampleDbEvent);
      prisma.event.delete.mockResolvedValue(sampleDbEvent);

      await eventService.deleteEvent('evt-1');
      expect(prisma.event.delete).toHaveBeenCalledWith({ where: { id: 'evt-1' } });
    });
  });
});
