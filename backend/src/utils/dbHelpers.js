const prisma = require('../config/db');
const { NotFoundError } = require('./errors');

/**
 * Fetches an event by ID using the provided Prisma client or transaction,
 * throwing NotFoundError when absent.
 */
async function findEventOrFail(id, client = prisma) {
  const event = await client.event.findUnique({ where: { id } });
  if (!event) {
    throw new NotFoundError('Event not found');
  }
  return event;
}

module.exports = {
  findEventOrFail,
};
