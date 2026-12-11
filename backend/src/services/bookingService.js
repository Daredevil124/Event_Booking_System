const prisma = require('../config/db');
const { BadRequestError, ForbiddenError, NotFoundError } = require('../utils/errors');
const { validateTicketCount, validatePositiveInteger } = require('../utils/validators');
const { serializeBooking, serializeEvent } = require('../utils/serializers');

async function bookTickets(userId, eventId, tickets) {
  const ticketCount = validateTicketCount(tickets);

  return prisma.$transaction(async (tx) => {
    const now = new Date();
    const event = await tx.event.findUnique({ where: { id: eventId } });
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    if (new Date(event.dateTime) <= now) {
      throw new BadRequestError('Cannot book tickets for an event that has already started or passed');
    }

    if (event.seatsAvailable < ticketCount) {
      throw new BadRequestError(`Only ${event.seatsAvailable} seat(s) available for this event`);
    }

    const decrementResult = await tx.event.updateMany({
      where: {
        id: eventId,
        seatsAvailable: { gte: ticketCount },
        dateTime: { gt: now },
      },
      data: {
        seatsAvailable: { decrement: ticketCount },
      },
    });

    if (decrementResult.count === 0) {
      throw new BadRequestError('Unable to complete booking: insufficient seats or event has started');
    }

    const totalPrice = Math.round(Number(event.ticketPrice) * ticketCount * 100) / 100;

    const booking = await tx.booking.create({
      data: {
        userId,
        eventId,
        tickets: ticketCount,
        totalPrice,
        status: 'CONFIRMED',
      },
      include: {
        event: true,
      },
    });

    return serializeBooking(booking);
  });
}

async function addSeats(eventId, seats) {
  const seatCount = validatePositiveInteger(seats, 'seats');

  const existing = await prisma.event.findUnique({ where: { id: eventId } });
  if (!existing) {
    throw new NotFoundError('Event not found');
  }

  const updated = await prisma.event.update({
    where: { id: eventId },
    data: {
      seatsAvailable: { increment: seatCount },
    },
  });

  return serializeEvent(updated);
}

async function getUserBookings(userId) {
  const bookings = await prisma.booking.findMany({
    where: { userId },
    include: { event: true },
    orderBy: { bookedAt: 'desc' },
  });
  return bookings.map(serializeBooking);
}

async function cancelBooking(userId, bookingId) {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });

    if (!booking) {
      throw new NotFoundError('Booking not found');
    }

    if (booking.userId !== userId) {
      throw new ForbiddenError('You are not authorized to cancel this booking');
    }

    if (booking.status === 'CANCELLED') {
      throw new BadRequestError('Booking has already been cancelled');
    }

    if (new Date(booking.event.dateTime) <= new Date()) {
      throw new BadRequestError('Cannot cancel a booking after the event has started');
    }

    const updatedBooking = await tx.booking.updateMany({
      where: {
        id: bookingId,
        status: 'CONFIRMED',
      },
      data: {
        status: 'CANCELLED',
      },
    });

    if (updatedBooking.count === 0) {
      throw new BadRequestError('Booking has already been cancelled');
    }

    const updatedEvent = await tx.event.update({
      where: { id: booking.eventId },
      data: {
        seatsAvailable: { increment: booking.tickets },
      },
    });

    return serializeBooking({
      ...booking,
      status: 'CANCELLED',
      event: updatedEvent,
    });
  });
}

module.exports = {
  bookTickets,
  addSeats,
  getUserBookings,
  cancelBooking,
};
