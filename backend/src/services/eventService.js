const prisma = require('../config/db');
const { BadRequestError, ConflictError, NotFoundError } = require('../utils/errors');
const { validateEventInput, validateEventUpdateInput } = require('../utils/validators');
const { serializeEvent } = require('../utils/serializers');

function parseOptionalPrice(raw, label) {
  if (raw === undefined || raw === '') return undefined;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new BadRequestError(`${label} must be a valid non-negative number`);
  }
  return parsed;
}

function parseOptionalDate(raw, label, isEndOfDay = false) {
  if (raw === undefined || raw === '') return undefined;
  const trimmed = String(raw).trim();
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestError(`${label} must be a valid date`);
  }
  if (isEndOfDay && /^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    parsed.setUTCHours(23, 59, 59, 999);
  }
  return parsed;
}

function buildSearchWhere(query = {}) {
  const where = {};

  if (query.name && String(query.name).trim()) {
    where.name = { contains: String(query.name).trim(), mode: 'insensitive' };
  }
  if (query.venue && String(query.venue).trim()) {
    where.venue = { contains: String(query.venue).trim(), mode: 'insensitive' };
  }
  if (query.category && String(query.category).trim()) {
    where.category = { contains: String(query.category).trim(), mode: 'insensitive' };
  }
  if (query.q && String(query.q).trim()) {
    const term = String(query.q).trim();
    where.OR = [
      { name: { contains: term, mode: 'insensitive' } },
      { venue: { contains: term, mode: 'insensitive' } },
      { category: { contains: term, mode: 'insensitive' } },
      { eventCode: { contains: term, mode: 'insensitive' } },
    ];
  }

  const startDate = parseOptionalDate(query.startDate, 'startDate', false);
  const endDate = parseOptionalDate(query.endDate, 'endDate', true);
  if (startDate && endDate && startDate > endDate) {
    throw new BadRequestError('startDate cannot be later than endDate');
  }
  if (startDate || endDate) {
    where.dateTime = {
      ...(startDate ? { gte: startDate } : {}),
      ...(endDate ? { lte: endDate } : {}),
    };
  }

  const minPrice = parseOptionalPrice(query.minPrice, 'minPrice');
  const maxPrice = parseOptionalPrice(query.maxPrice, 'maxPrice');
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw new BadRequestError('minPrice cannot exceed maxPrice');
  }
  if (minPrice !== undefined || maxPrice !== undefined) {
    where.ticketPrice = {
      ...(minPrice !== undefined ? { gte: minPrice } : {}),
      ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
    };
  }

  return where;
}

async function createEvent(payload) {
  const data = validateEventInput(payload);

  const existing = await prisma.event.findUnique({
    where: { eventCode: data.eventCode },
  });
  if (existing) {
    throw new ConflictError(`Event code "${data.eventCode}" already exists`);
  }

  const event = await prisma.event.create({ data });
  return serializeEvent(event);
}

async function listUpcomingEvents() {
  const events = await prisma.event.findMany({
    where: { dateTime: { gt: new Date() } },
    orderBy: { dateTime: 'asc' },
  });
  return events.map(serializeEvent);
}

async function searchEvents(query) {
  const where = buildSearchWhere(query);
  const events = await prisma.event.findMany({
    where,
    orderBy: { dateTime: 'asc' },
  });
  return events.map(serializeEvent);
}

async function updateEvent(id, payload) {
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Event not found');
  }

  const data = validateEventUpdateInput(payload);

  if (data.eventCode !== undefined) {
    const duplicate = await prisma.event.findUnique({
      where: { eventCode: data.eventCode },
    });
    if (duplicate && duplicate.id !== id) {
      throw new ConflictError(`Event code "${data.eventCode}" already exists`);
    }
  }

  const updated = await prisma.event.update({
    where: { id },
    data,
  });
  return serializeEvent(updated);
}

async function deleteEvent(id) {
  const existing = await prisma.event.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Event not found');
  }

  await prisma.event.delete({ where: { id } });
}

module.exports = {
  createEvent,
  listUpcomingEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
};
