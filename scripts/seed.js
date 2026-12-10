import { randomBytes } from 'node:crypto';
import { createDatabase } from '../src/db/connection.js';
import { createAuthService } from '../src/services/authService.js';
import { createSqliteRepository } from '../src/repositories/sqlite.js';
import { createEventService } from '../src/services/eventService.js';

const demoAccounts = [
  {
    email: 'organizer@example.test',
    password: 'OrganizerDemo2026!',
    role: 'organizer'
  },
  {
    email: 'attendee@example.test',
    password: 'AttendeeDemo2026!',
    role: 'attendee'
  },
  {
    email: 'staff@example.test',
    password: 'StaffDemo2026!',
    role: 'staff'
  }
];

const demoEvents = [
  {
    title: 'Lagos Tech and Startup Meetup',
    legacyTitle: 'Portfolio Demo: Lagos Creator Meetup',
    city: 'Lagos',
    venue: 'Landmark Centre',
    daysFromToday: 60,
    tiers: [
      { name: 'General', priceCents: 500000, capacity: 100 },
      { name: 'Limited VIP', priceCents: 1250000, capacity: 2 }
    ]
  },
  {
    title: 'Ibadan Innovation Forum',
    legacyTitle: 'Portfolio Demo: Ibadan Innovation Forum',
    city: 'Ibadan',
    venue: 'The Polytechnic Ibadan Conference Centre',
    daysFromToday: 65,
    tiers: [
      { name: 'General', priceCents: 350000, capacity: 80 },
      { name: 'Premium', priceCents: 900000, capacity: 20 }
    ]
  },
  {
    title: 'Abuja Product and Design Summit',
    legacyTitle: 'Portfolio Demo: Abuja Product Summit',
    city: 'Abuja',
    venue: "Shehu Musa Yar'Adua Centre",
    daysFromToday: 70,
    tiers: [
      { name: 'General', priceCents: 600000, capacity: 120 },
      { name: 'Premium', priceCents: 1500000, capacity: 25 }
    ]
  }
];

function dateFromToday(days, today) {
  return new Date(Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate() + days,
    17
  )).toISOString();
}

const database = createDatabase();
const repository = createSqliteRepository(database);
const events = createEventService(repository);
const auth = createAuthService(repository, {
  secret: randomBytes(32).toString('hex')
});

try {
  const users = new Map();
  for (const account of demoAccounts) {
    const existing = await repository.getUserByEmail(account.email);
    if (!existing) continue;

    let session;
    try {
      session = await auth.login({
        email: account.email,
        password: account.password
      });
    } catch (error) {
      if (error?.code === 'INVALID_CREDENTIALS') {
        throw new Error(
          `Demo account ${account.email} already exists with a different password. `
          + 'It was not changed. Use a fresh DB_PATH for an isolated demo database.'
        );
      }
      throw error;
    }
    if (session.user.role !== account.role) {
      throw new Error(
        `Demo account ${account.email} already exists with role ${session.user.role}; `
        + `expected ${account.role}. It was not changed. Use a fresh DB_PATH for an isolated demo database.`
      );
    }
    users.set(account.role, session.user);
  }

  for (const account of demoAccounts) {
    if (users.has(account.role)) continue;
    const { user } = await auth.signup(account);
    users.set(account.role, user);
    console.log(`Created demo account ${account.email}`);
  }

  const organizer = users.get('organizer');
  const today = new Date();
  for (const fixture of demoEvents) {
    const date = dateFromToday(fixture.daysFromToday, today);
    let event = (await repository.listEvents()).find(({ title }) =>
      title === fixture.title || title === fixture.legacyTitle
    );

    if (event && event.organizerId !== organizer.id) {
      throw new Error(
        `An event titled "${fixture.title}" already exists under another organizer; `
        + 'it was not changed.'
      );
    }

    if (!event) {
      event = await events.create({
        title: fixture.title,
        city: fixture.city,
        venue: fixture.venue,
        date
      }, organizer.id);
    } else {
      database.prepare(
        'UPDATE events SET title = ?, date = ? WHERE id = ? AND organizer_id = ?'
      ).run(fixture.title, date, event.id, organizer.id);
    }

    for (const tier of fixture.tiers) {
      const currentEvent = await repository.getEvent(event.id);
      if ([...currentEvent.tiers.values()].some((existingTier) => existingTier.name === tier.name)) {
        continue;
      }
      await events.addTier(event.id, tier, organizer.id);
    }

    event = await repository.getEvent(event.id);
    if (event.status !== 'PUBLISHED') {
      await events.publish(event.id, organizer.id);
    }
    console.log(`Ready: ${event.title} - ${event.city}, ${event.date}`);
  }

  console.log('\nDemo-only login details:');
  for (const account of demoAccounts) {
    console.log(`  ${account.role}: ${account.email} / ${account.password}`);
  }
  console.log('\nNo existing records were deleted. Demo event dates are refreshed on each run.');
} finally {
  database.close();
}
