const bookingService = require('../services/bookingService');
const asyncHandler = require('../utils/asyncHandler');

const bookTickets = asyncHandler(async (req, res) => {
  const booking = await bookingService.bookTickets(
    req.user.id,
    req.params.id,
    req.body.tickets
  );
  return res.status(201).json({ booking });
});

const addSeats = asyncHandler(async (req, res) => {
  const event = await bookingService.addSeats(req.params.id, req.body.seats);
  return res.status(200).json({ event });
});

const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await bookingService.getUserBookings(req.user.id);
  return res.status(200).json({ bookings });
});

const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.cancelBooking(req.user.id, req.params.id);
  return res.status(200).json({ booking });
});

module.exports = {
  bookTickets,
  addSeats,
  getMyBookings,
  cancelBooking,
};
