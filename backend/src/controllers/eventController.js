const eventService = require('../services/eventService');
const asyncHandler = require('../utils/asyncHandler');

const createEvent = asyncHandler(async (req, res) => {
  const event = await eventService.createEvent(req.body);
  return res.status(201).json({ event });
});

const listUpcomingEvents = asyncHandler(async (_req, res) => {
  const events = await eventService.listUpcomingEvents();
  return res.status(200).json({ events });
});

const searchEvents = asyncHandler(async (req, res) => {
  const events = await eventService.searchEvents(req.query);
  return res.status(200).json({ events });
});

const updateEvent = asyncHandler(async (req, res) => {
  const event = await eventService.updateEvent(req.params.id, req.body);
  return res.status(200).json({ event });
});

const deleteEvent = asyncHandler(async (req, res) => {
  await eventService.deleteEvent(req.params.id);
  return res.status(200).json({ message: 'Event deleted successfully' });
});

module.exports = {
  createEvent,
  listUpcomingEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
};
