require('dotenv').config();
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

/**
 * Seeds a default Admin account and sample upcoming events idempotently.
 */
async function seed() {
  const adminName = process.env.ADMIN_NAME || 'System Admin';
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@eventbooking.com').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';

  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    await prisma.user.create({
      data: {
        name: adminName,
        email: adminEmail,
        passwordHash,
        role: 'ADMIN',
      },
    });
    console.log(`Seeded admin account: ${adminEmail}`);
  } else {
    console.log(`Admin account already exists: ${adminEmail}`);
  }

  const now = new Date();
  const daysFromNow = (days) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  const sampleEvents = [
    {
      eventCode: 'CON-2027-01',
      name: 'Midnight Resonance Symphony',
      venue: 'Grand Symphony Hall, Mumbai',
      category: 'concert',
      dateTime: daysFromNow(14),
      ticketPrice: 75.0,
      seatsAvailable: 120,
    },
    {
      eventCode: 'CNF-2027-02',
      name: 'Full-Stack Engineering Summit',
      venue: 'Tech Convention Center, Bengaluru',
      category: 'conference',
      dateTime: daysFromNow(21),
      ticketPrice: 149.99,
      seatsAvailable: 250,
    },
    {
      eventCode: 'SPT-2027-03',
      name: 'Premier City Derby Finals',
      venue: 'National Arena, Delhi',
      category: 'sports',
      dateTime: daysFromNow(30),
      ticketPrice: 60.0,
      seatsAvailable: 80,
    },
    {
      eventCode: 'THT-2027-04',
      name: 'The Glass Stage',
      venue: 'Royal Theatre, Pune',
      category: 'theatre',
      dateTime: daysFromNow(10),
      ticketPrice: 45.5,
      seatsAvailable: 50,
    },
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }

  console.log('Seeded sample upcoming events.');
}

seed()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
