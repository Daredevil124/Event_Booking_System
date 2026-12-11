function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

function serializeEvent(event) {
  if (!event) return null;
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: event.dateTime,
    ticketPrice: Number(event.ticketPrice),
    seatsAvailable: event.seatsAvailable,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

function serializeBooking(booking) {
  if (!booking) return null;
  return {
    id: booking.id,
    userId: booking.userId,
    eventId: booking.eventId,
    tickets: booking.tickets,
    totalPrice: Number(booking.totalPrice),
    status: String(booking.status).toLowerCase(),
    bookedAt: booking.bookedAt,
    ...(booking.event ? { event: serializeEvent(booking.event) } : {}),
  };
}

module.exports = {
  sanitizeUser,
  serializeEvent,
  serializeBooking,
};
