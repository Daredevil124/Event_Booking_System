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
    event: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    booking: {
      findMany: jest.fn(),
    },
    $transaction: jest.fn(async (cb) => cb(mockTx)),
    __mockTx: mockTx,
  };
});

const prisma = require('../../src/config/db');
const bookingService = require('../../src/services/bookingService');

describe('bookingService', () => {
  const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const futureEvent = {
    id: 'evt-1',
    eventCode: 'EVT-101',
    name: 'Indie Concert',
    venue: 'Arena',
    category: 'concert',
    dateTime: futureDate,
    ticketPrice: '50.00',
    seatsAvailable: 10,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    prisma.$transaction.mockImplementation(async (cb) => cb(prisma.__mockTx));
  });

  describe('bookTickets', () => {
    it('books tickets atomically, computes totalPrice, and returns confirmed booking', async () => {
      const tx = prisma.__mockTx;
      tx.event.findUnique.mockResolvedValue(futureEvent);
      tx.event.updateMany.mockResolvedValue({ count: 1 });
      tx.booking.create.mockResolvedValue({
        id: 'bk-1',
        userId: 'user-1',
        eventId: 'evt-1',
        tickets: 3,
        totalPrice: '150.00',
        status: 'CONFIRMED',
        bookedAt: new Date(),
        event: { ...futureEvent, seatsAvailable: 7 },
      });

      const booking = await bookingService.bookTickets('user-1', 'evt-1', 3);

      expect(tx.event.updateMany).toHaveBeenCalledWith({
        where: {
          id: 'evt-1',
          seatsAvailable: { gte: 3 },
          dateTime: { gt: expect.any(Date) },
        },
        data: { seatsAvailable: { decrement: 3 } },
      });
      expect(tx.booking.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: 'user-1',
            eventId: 'evt-1',
            tickets: 3,
            totalPrice: 150,
            status: 'CONFIRMED',
          }),
        })
      );
      expect(booking.status).toBe('confirmed');
      expect(booking.totalPrice).toBe(150);
    });

    it('rejects non-integer or < 1 ticket counts without touching database', async () => {
      await expect(bookingService.bookTickets('user-1', 'evt-1', 0)).rejects.toMatchObject({
        statusCode: 400,
      });
      await expect(bookingService.bookTickets('user-1', 'evt-1', -2)).rejects.toMatchObject({
        statusCode: 400,
      });
      await expect(bookingService.bookTickets('user-1', 'evt-1', 1.5)).rejects.toMatchObject({
        statusCode: 400,
      });
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('rejects booking when event is not found (404)', async () => {
      prisma.__mockTx.event.findUnique.mockResolvedValue(null);

      await expect(bookingService.bookTickets('user-1', 'evt-missing', 2)).rejects.toMatchObject({
        statusCode: 404,
      });
    });

    it('rejects booking for past events (400) without updating seats', async () => {
      prisma.__mockTx.event.findUnique.mockResolvedValue({ ...futureEvent, dateTime: pastDate });

      await expect(bookingService.bookTickets('user-1', 'evt-1', 2)).rejects.toMatchObject({
        statusCode: 400,
      });
      expect(prisma.__mockTx.event.updateMany).not.toHaveBeenCalled();
    });

    it('rejects booking when requested tickets exceed seatsAvailable (400)', async () => {
      prisma.__mockTx.event.findUnique.mockResolvedValue({ ...futureEvent, seatsAvailable: 2 });

      await expect(bookingService.bookTickets('user-1', 'evt-1', 5)).rejects.toMatchObject({
        statusCode: 400,
      });
      expect(prisma.__mockTx.event.updateMany).not.toHaveBeenCalled();
    });
  });

  describe('addSeats', () => {
    it('increments seatsAvailable for an existing event', async () => {
      prisma.event.findUnique.mockResolvedValue(futureEvent);
      prisma.event.update.mockResolvedValue({ ...futureEvent, seatsAvailable: 60 });

      const updated = await bookingService.addSeats('evt-1', 50);

      expect(prisma.event.update).toHaveBeenCalledWith({
        where: { id: 'evt-1' },
        data: { seatsAvailable: { increment: 50 } },
      });
      expect(updated.seatsAvailable).toBe(60);
    });

    it('rejects invalid seat counts and missing events', async () => {
      await expect(bookingService.addSeats('evt-1', 0)).rejects.toMatchObject({ statusCode: 400 });
      await expect(bookingService.addSeats('evt-1', 2.5)).rejects.toMatchObject({ statusCode: 400 });

      prisma.event.findUnique.mockResolvedValue(null);
      await expect(bookingService.addSeats('missing', 10)).rejects.toMatchObject({
        statusCode: 404,
      });
    });
  });

  describe('getUserBookings', () => {
    it('returns serialized bookings for the logged-in user', async () => {
      prisma.booking.findMany.mockResolvedValue([
        {
          id: 'bk-1',
          userId: 'user-1',
          eventId: 'evt-1',
          tickets: 2,
          totalPrice: '100.00',
          status: 'CONFIRMED',
          bookedAt: new Date(),
          event: futureEvent,
        },
      ]);

      const bookings = await bookingService.getUserBookings('user-1');

      expect(prisma.booking.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
        include: { event: true },
        orderBy: { bookedAt: 'desc' },
      });
      expect(bookings[0].status).toBe('confirmed');
      expect(bookings[0].totalPrice).toBe(100);
    });
  });

  describe('cancelBooking', () => {
    const confirmedBooking = {
      id: 'bk-1',
      userId: 'user-1',
      eventId: 'evt-1',
      tickets: 3,
      totalPrice: '150.00',
      status: 'CONFIRMED',
      bookedAt: new Date(),
      event: futureEvent,
    };

    it('cancels booking owned by user before event start and restores seats', async () => {
      const tx = prisma.__mockTx;
      tx.booking.findUnique.mockResolvedValue(confirmedBooking);
      tx.booking.updateMany.mockResolvedValue({ count: 1 });
      tx.event.update.mockResolvedValue({ ...futureEvent, seatsAvailable: 13 });

      const result = await bookingService.cancelBooking('user-1', 'bk-1');

      expect(tx.booking.updateMany).toHaveBeenCalledWith({
        where: { id: 'bk-1', status: 'CONFIRMED' },
        data: { status: 'CANCELLED' },
      });
      expect(tx.event.update).toHaveBeenCalledWith({
        where: { id: 'evt-1' },
        data: { seatsAvailable: { increment: 3 } },
      });
      expect(result.status).toBe('cancelled');
      expect(result.event.seatsAvailable).toBe(13);
    });

    it('forbids another user from cancelling someone else booking (403)', async () => {
      prisma.__mockTx.booking.findUnique.mockResolvedValue(confirmedBooking);

      await expect(bookingService.cancelBooking('other-user', 'bk-1')).rejects.toMatchObject({
        statusCode: 403,
      });
    });

    it('rejects cancelling an already cancelled booking (400)', async () => {
      prisma.__mockTx.booking.findUnique.mockResolvedValue({
        ...confirmedBooking,
        status: 'CANCELLED',
      });

      await expect(bookingService.cancelBooking('user-1', 'bk-1')).rejects.toMatchObject({
        statusCode: 400,
      });
    });

    it('rejects cancelling a booking after the event has started (400)', async () => {
      prisma.__mockTx.booking.findUnique.mockResolvedValue({
        ...confirmedBooking,
        event: { ...futureEvent, dateTime: pastDate },
      });

      await expect(bookingService.cancelBooking('user-1', 'bk-1')).rejects.toMatchObject({
        statusCode: 400,
      });
    });
  });
});
