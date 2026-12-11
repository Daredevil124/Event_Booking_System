const { BadRequestError } = require('./errors');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function requireNonEmptyString(value, fieldName, minLength = 1) {
  if (typeof value !== 'string' || value.trim().length < minLength) {
    throw new BadRequestError(
      `${fieldName} must be at least ${minLength} character${minLength > 1 ? 's' : ''} long`
    );
  }
  return value.trim();
}

function validateEmail(email) {
  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    throw new BadRequestError('A valid email address is required');
  }
  return email.trim().toLowerCase();
}

function validateRegisterInput(payload = {}) {
  const name = requireNonEmptyString(payload.name, 'Name', 2);
  const email = validateEmail(payload.email);

  if (typeof payload.password !== 'string' || payload.password.length < 6) {
    throw new BadRequestError('Password must be at least 6 characters long');
  }

  return {
    name,
    email,
    password: payload.password,
  };
}

function validateLoginInput(payload = {}) {
  const email = validateEmail(payload.email);

  if (typeof payload.password !== 'string' || payload.password.length === 0) {
    throw new BadRequestError('Password is required');
  }

  return {
    email,
    password: payload.password,
  };
}

function validatePositiveInteger(value, fieldName = 'value') {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new BadRequestError(`${fieldName} must be a whole number of at least 1`);
  }
  return value;
}

function validateTicketCount(tickets) {
  return validatePositiveInteger(tickets, 'tickets');
}

function validateNonNegativeInteger(value, fieldName) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new BadRequestError(`${fieldName} must be a whole number of 0 or more`);
  }
  return value;
}

function validateTicketPrice(price) {
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) {
    throw new BadRequestError('Ticket price must be a valid non-negative number');
  }
  return Math.round(price * 100) / 100;
}

function validateDateTime(value) {
  if (value === undefined || value === null || value === '') {
    throw new BadRequestError('A valid event date and time is required');
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestError('A valid event date and time is required');
  }
  return parsed;
}

function validateEventInput(payload = {}) {
  return {
    eventCode: requireNonEmptyString(payload.eventCode, 'Event code', 1),
    name: requireNonEmptyString(payload.name, 'Event name', 1),
    venue: requireNonEmptyString(payload.venue, 'Venue', 1),
    category: requireNonEmptyString(payload.category, 'Category', 1).toLowerCase(),
    dateTime: validateDateTime(payload.dateTime),
    ticketPrice: validateTicketPrice(payload.ticketPrice),
    seatsAvailable: validateNonNegativeInteger(payload.seatsAvailable, 'seatsAvailable'),
  };
}

function validateEventUpdateInput(payload = {}) {
  const updates = {};

  if (payload.eventCode !== undefined) {
    updates.eventCode = requireNonEmptyString(payload.eventCode, 'Event code', 1);
  }
  if (payload.name !== undefined) {
    updates.name = requireNonEmptyString(payload.name, 'Event name', 1);
  }
  if (payload.venue !== undefined) {
    updates.venue = requireNonEmptyString(payload.venue, 'Venue', 1);
  }
  if (payload.category !== undefined) {
    updates.category = requireNonEmptyString(payload.category, 'Category', 1).toLowerCase();
  }
  if (payload.dateTime !== undefined) {
    updates.dateTime = validateDateTime(payload.dateTime);
  }
  if (payload.ticketPrice !== undefined) {
    updates.ticketPrice = validateTicketPrice(payload.ticketPrice);
  }
  if (payload.seatsAvailable !== undefined) {
    updates.seatsAvailable = validateNonNegativeInteger(payload.seatsAvailable, 'seatsAvailable');
  }

  if (Object.keys(updates).length === 0) {
    throw new BadRequestError('Provide at least one valid field to update');
  }

  return updates;
}

module.exports = {
  validateRegisterInput,
  validateLoginInput,
  validatePositiveInteger,
  validateTicketCount,
  validateEventInput,
  validateEventUpdateInput,
};
