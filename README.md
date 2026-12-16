# Event Ticketing and Booking: Course Capstone

**Organizers publish events. Attendees buy tickets. Staff check people in with QR codes.**

## Screenshots

<figure>
  <img src="docs/screenshots/ticketing-3-booking-qr.png" alt="My tickets page showing a paid booking with a QR code." width="800">
  <figcaption>Paid booking with a signed QR ticket.</figcaption>
</figure>

<figure>
  <img src="docs/screenshots/ticketing-1-events.png" alt="Events list with search, city, price and sort filters." width="800">
  <figcaption>Browse and filter published events.</figcaption>
</figure>

<figure>
  <img src="docs/screenshots/ticketing-2-event-detail.png" alt="Event page showing two ticket tiers and remaining seats." width="800">
  <figcaption>Ticket tiers with live availability.</figcaption>
</figure>

<figure>
  <img src="docs/screenshots/ticketing-6-tests.png" alt="Terminal output showing 54 passing tests and 0 failing." width="800">
  <figcaption>54 automated tests passing.</figcaption>
</figure>

This is a local project; it is not deployed.

[Watch the 2-minute demo](https://youtu.be/-pTh4N-yRLc)

## Current functionality

| Role | What they can do |
|---|---|
| **Organizer** | Create events, add ticket tiers, publish or unpublish events, and list their own events. Event editing and organizer booking lists are not implemented. |
| **Attendee** | Browse and search events, book tickets, use mock payment, cancel and receive a policy-based simulated refund, join waitlists, accept offers, and view their own tickets and paid-ticket QR codes. |
| **Staff** | Select an event and check in a paid ticket using its signed code. The page accepts pasted code or input from a scanner that types like a keyboard; it does not use a camera. Staff-to-event assignments are not implemented. |

## Stack

- **Frontend:** HTML, CSS, JavaScript (no framework)
- **Backend:** Node.js 22.13 or newer, JavaScript API
- **Database:** SQLite
- **Tests:** Node's built-in test runner
- No npm package installation is required. The QR encoder is vendored locally; no external QR service is used. Check your Node version with `node --version`.

## Quick start

Clone the repository and enter its folder:

```text
git clone https://github.com/Acedigitals/event-ticketing-api.git
cd event-ticketing-api
```

Run the following commands in order. The optional `DB_PATH` setting uses a separate database file for the portfolio demo. If it is omitted, the app uses `data/ticketing.sqlite`. Keep the setting in the same terminal for both seeding and starting the app.

<table>
  <thead>
    <tr><th>PowerShell</th><th>macOS / Linux (bash)</th></tr>
  </thead>
  <tbody>
    <tr>
      <td valign="top"><pre><code>node --version
npm test

$env:DB_PATH = 'data\portfolio-demo.sqlite'
npm run seed

$env:JWT_SECRET = (node -p "require('node:crypto').randomBytes(32).toString('hex')").Trim()
$env:TICKET_TOKEN_SECRET = (node -p "require('node:crypto').randomBytes(32).toString('hex')").Trim()
npm start</code></pre></td>
      <td valign="top"><pre><code>node --version
npm test

export DB_PATH='data/portfolio-demo.sqlite'
npm run seed

export JWT_SECRET="$(node -p "require('node:crypto').randomBytes(32).toString('hex')")"
export TICKET_TOKEN_SECRET="$(node -p "require('node:crypto').randomBytes(32).toString('hex')")"
npm start</code></pre></td>
    </tr>
  </tbody>
</table>

Node.js 22.13 or newer is required. No `npm install` is needed. The two secrets must be different and each at least 32 characters. Keep them out of Git and do not use these example commands for production secrets. The server listens on port 3000 by default; open [http://localhost:3000](http://localhost:3000).

`npm run seed` adds or reuses three demo accounts and three published events with two tiers each. The command prints demo-only login details for `organizer@example.test`, `attendee@example.test`, and `staff@example.test`. The pre-written events appear in the app only after the seed command runs. The seed does not delete existing records; if a demo email already has a different password or role, it stops without changing that account. Use the optional `DB_PATH` setting above for an isolated demo database.

## Tests

The suite currently has 54 passing tests and covers domain rules, event search and sorting, HTTP and API flows, authentication and authorization, SQLite migrations, refunds, expiry, waitlists, ticket QR and check-in, rate limits, security headers, and concurrent seat reservation. Run it with `npm test`.

## API

Protected endpoints require an `Authorization: Bearer <token>` header.

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Check server health |
| POST | `/api/auth/signup` | Create an account |
| POST | `/api/auth/login` | Log in |
| GET | `/api/auth/me` | Get the current account |
| GET | `/api/events` | Search and filter published events |
| POST | `/api/events` | Create an event |
| GET | `/api/events/:id` | View an event |
| POST | `/api/events/:id/tiers` | Add a ticket tier |
| POST | `/api/events/:id/publish` | Publish an event |
| POST | `/api/events/:id/unpublish` | Return an event to draft status |
| GET | `/api/organizer/events` | List the current organizer's events |
| GET | `/api/bookings` | List the current attendee's bookings |
| POST | `/api/bookings` | Create a ticket booking |
| GET | `/api/bookings/:reference` | View an owned booking |
| POST | `/api/bookings/:reference/pay` | Pay through the mock payment gateway |
| POST | `/api/bookings/:reference/cancel` | Cancel a booking |
| GET | `/api/bookings/:reference/refund-preview` | Preview a simulated refund |
| POST | `/api/waitlist` | Join a sold-out tier waitlist |
| GET | `/api/waitlist/offers` | List the current attendee's offers |
| POST | `/api/waitlist/offers/:id/accept` | Accept an active waitlist offer |
| POST | `/api/checkin` | Check in a signed ticket (staff only) |
| GET | `/openapi.json` | Return the OpenAPI specification |

See the [API examples](docs/api-examples.md) and the [OpenAPI specification](openapi.json) for request details.

## Key technical decisions

- **Stable merge sort:** `mergeSort` in `src/domain/sorting.js` returns a new sorted array and takes the left item first when values compare equally, preserving their order. Event search uses it to sort filtered results.
- **Linked-list FIFO queue:** `Queue` in `src/domain/waitlistQueue.js` is the in-memory waitlist structure, with O(1) enqueue and dequeue operations. Saved waitlist entries use SQLite rows ordered by join time.
- **Booking state machine:** `canTransition` and `assertTransition` in `src/domain/bookingStateMachine.js` define permitted booking-status changes and reject invalid transitions.
- **Atomic seat reservation:** `reserveSeats` in `src/repositories/sqlite.js` uses one conditional `UPDATE` so seats are reserved only when the requested quantity fits the tier capacity; it reports sold out when no row changes.

## Limitations

- Payments and refunds are simulated; no real payment provider or money movement is configured.
- Signup allows users to choose the staff role. Production use should restrict privileged account creation.
- Organizer event editing and organizer booking lists are not implemented.
- Staff check-in does not scan with a camera; staff can paste the signed code or use a scanner that types like a keyboard.
- This is a local project and is not deployed.

## The three hard problems

1. **Overselling.** One ticket is left and fifty people press Buy at the same moment. Exactly one of them must get it.
2. **Refunds.** When someone cancels, how much money goes back depends on how close the event is, and the seats must be released exactly once.
3. **Waitlists.** When an event is sold out and a seat frees up, the person who has waited longest is offered it, for a limited time, and then it passes to the next person.

## Course context

### How the course works

Every Build session has four steps:

1. **Gap lesson.** The instructor teaches the things needed for the build that have not been taught yet.
2. **Prompt and build.** A clear description of the milestone and its rules is given to an AI tool, which writes a first draft.
3. **Review.** The code is read and run; problems are identified and fixed, and the AI is told why the result was wrong.
4. **Ship.** The work is committed on a branch named `build-N`, a pull request is opened into `main`, and it is merged.

**The AI writing the code is not the skill being graded.** The skill is knowing what to ask for and deciding whether the result is correct.

### The AI log

Keep a file called [`docs/ai-log.md`](docs/ai-log.md). For every important prompt, record:

- what was asked,
- what came back,
- what was wrong with it (or "nothing"), and what was changed.

At least one entry is added in every build. The log counts toward the grade.

### The nine Build classes

The capstone is built in nine Build classes, one milestone each. Every class follows the same four steps: a short gap lesson, prompt and build, review, and ship. The full list of what each class delivers and when it is done is in [docs/milestones.md](docs/milestones.md).

| Build | Class | Deliverable | New ideas taught first |
| --- | --- | --- | --- |
| 1 | Domain core in the terminal | Events, ticket tiers, bookings with a capacity rule, a first-in-first-out waitlist, fast lookup by reference | Running Node, modules, `Map`, classes, errors, money as whole cents, Big O |
| 2 | Search, sorting and the first tests | Search, filter and sort events with a custom merge sort, the backlog as user stories, the first automated tests | `node:test`, pure functions, comparators, stability, user stories and acceptance criteria |
| 3 | Architecture, state machine and server skeleton | A layered design, the booking life cycle as a state machine, a web server with `/health` and static files | HTTP requests and responses, status codes, routers, state machines, diagrams |
| 4 | A working REST API (in memory) | Create, publish, search, book, pay (mock) and cancel through an API | `async`/`await`, dependency injection, repositories, REST design |
| 5 | SQLite and the overselling fix | Data in SQLite, and the last-ticket problem reproduced and then fixed | SQL, atomic updates, constraints, parameterised queries, concurrency |
| 6 | Frontend on mock data | Browse, filter, view an event, choose tickets, check out with a countdown, mock card payment | The DOM, forms, ES modules in the browser, accessibility basics |
| 7 | Login, roles and a connected app | Signup and login, three roles, private data, the website talking to the real API | `fetch`, password hashing, tokens, authentication versus authorization |
| 8 | Refunds, waitlist, expiry and a real test suite | A refund policy, cancelling, waitlist offers with a time limit, unpaid bookings that expire, a debugging exercise | A controllable clock in tests, boundary cases, testing concurrency, debugging method, scheduled jobs |
| 9 | QR check-in, CI and security | Signed QR tickets, staff check-in, forged and repeated scans rejected, security headers, rate limiting, tests on every push, a demo-ready project | Signing versus encrypting, GitHub Actions, security headers, secrets |

The three hard problems arrive where expected: overselling in Build 5, and refunds and waitlists in Build 8.

For every Build class, work on a branch named `build-N` (for example `build-2`), open a pull request into `main`, and merge it.

### Build 1: run it

Build 1 is the domain core: the rules of booking, running in the terminal. There is no website, API or database yet. Those arrive in later builds.

#### 1. Check Node

```bash
node --version      # must print v22.13.0 or higher
```

If it is lower, install the current LTS from https://nodejs.org and open a new terminal.

#### 2. Get the code

```bash
git clone https://github.com/Acedigitals/event-ticketing-api.git
cd event-ticketing-api
```

There is nothing to `npm install`; the project has no npm package dependencies.

#### 3. Run the demo

```bash
npm run demo
```

The demo shows Ada booking 2 of 3 seats, Bayo being refused for asking for 2 when only 1 is left (`SOLD_OUT`), the event selling out, two people joining the waitlist, a booking being found by its reference, and Ada cancelling so seats are freed and the next person in line is shown. The reference code and IDs change on every run. That is expected.

#### 4. Run the benchmark

```bash
npm run benchmark
```

It looks up 500 bookings among 100,000, once with `Array.find` and once with `Map.get`. The exact times depend on the computer, but the Map should be hundreds of times faster. Open `scripts/benchmark-lookup.js`, double `BOOKINGS`, and run it again. Which number grows, and which stays flat?

#### 5. Read the code

Read in this order:

1. `src/domain/errors.js`: one error type with a code, such as `SOLD_OUT`.
2. `src/domain/ids.js`: IDs and booking references.
3. `src/domain/inventory.js`: tiers, seats left, and the booking rules.
4. `src/domain/waitlistQueue.js`: a first-in-first-out queue built from a linked list.
5. `scripts/demo.js`: how the pieces are used together.

#### If something goes wrong

| You see | Do this |
|---|---|
| `command not found: node` | Install Node (step 1). |
| `SyntaxError: Cannot use import statement` or an unknown-option error | The Node version is too old. Upgrade to 22.13 or higher. |
| `Cannot find module` | The terminal is in the wrong folder. Run `pwd` and `cd` into the project root, where `package.json` is. |

#### Your Build 1 task

Follow the "Done when" list in [docs/build-1.md](docs/build-1.md). Work on a branch called `build-1`, add the first entry to `docs/ai-log.md`, and open a pull request into `main`.

### Rules of the road

- Work on a branch called `build-N`, open a pull request, and merge it to `main`. Do not push straight to `main`.
- Never commit secrets, passwords or `.env` files.
- Money is stored as whole numbers of the smallest unit (kobo or cents), never as decimals.
- Every line of the project, including lines written by AI, is the student's responsibility.

## Documents

- [docs/milestones.md](docs/milestones.md): the nine Builds at a glance, with a glossary.
- [docs/build-1.md](docs/build-1.md) to [docs/build-9.md](docs/build-9.md): one file per Build, with deliverables and user stories with acceptance criteria.
- [docs/user-stories.md](docs/user-stories.md): the product backlog and the definition of done.
- [docs/api-examples.md](docs/api-examples.md): example API requests and Build 9 setup notes.
- [docs/security-checklist.md](docs/security-checklist.md): security controls and demo limitations.
- [docs/ai-log.md](docs/ai-log.md): prompts, implementation notes, corrections, and validation history.

## Project layout

```text
src/domain/       core event, booking, search, and state-machine rules
src/services/     application and business workflows
src/repositories/ in-memory and SQLite data access
src/db/           SQLite schema, connection, and migrations
src/http/         HTTP application, router, and security headers
src/routes/       authentication and check-in route handlers
src/jobs/         scheduled expiry and maintenance work
src/lib/          clocks, tokens, rate limiting, and payment helpers
public/           browser pages, styles, and JavaScript modules
scripts/          demos, seed tools, benchmark, and oversell exercise
test/             automated tests using node:test
docs/             build requirements, user stories, API, and security docs
```
