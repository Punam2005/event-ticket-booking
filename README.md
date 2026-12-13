# Seatline: Event Ticket Booking System

A full-stack event ticketing app built for the Incubyte TDD kata. People can browse upcoming
concerts, conferences, matches and plays, search and filter them, book tickets and cancel bookings.
Admins create, edit and delete events and add seats.

- **Backend:** Node.js, Express 5, MongoDB (Mongoose), JWT auth, zod validation
- **Frontend:** React 19 SPA, Vite, Tailwind CSS v4, React Router
- **Testing:** Jest + Supertest (API), Vitest + React Testing Library (UI), built test-first
- **CI/CD:** GitHub Actions (lint, tests against a real MongoDB, build) → Render (API) + Vercel (web)

> **Live demo:** [https://event-ticket-booking-tau-five.vercel.app/](https://event-ticket-booking-tau-five.vercel.app/) · **API:** [https://event-ticket-booking-2etx.onrender.com/](https://event-ticket-booking-2etx.onrender.com/)

![Events page](docs/screenshots/02-events.png)

---

## Contents

1. [Features](#features)
2. [Architecture](#architecture)
3. [API reference](#api-reference)
4. [Business rules and where they are enforced](#business-rules-and-where-they-are-enforced)
5. [Run it locally](#run-it-locally)
6. [Tests](#tests)
7. [CI/CD and deployment](#cicd-and-deployment)
8. [Screenshots](#screenshots)
9. [How this was built (TDD)](#how-this-was-built-tdd)
10. [My AI Usage](#my-ai-usage)

---

## Features

**Everyone (after logging in)**
- Register and log in (JWT, stored in the browser; the session is restored on reload).
- Browse upcoming events, soonest first, shown as ticket stubs with date, venue, price and seats left.
- Browse events and personal bookings in cursor-based pages, with next and previous navigation.
- Search by name, and filter by venue, category, date range and price range.
- Book tickets with a picker capped at the seats available, with a live total. The Book button is
  disabled when an event is sold out or has started.
- My bookings: every booking with its total and status. Bookings can be cancelled (after a
  confirmation step) until the event starts.

**Admins**
- Create, edit and delete events (events with active bookings can't be deleted).
- Add seats to an event.
- Admins are created with a seed script. Nobody can make themselves an admin through the API.

---

## Architecture

```
event-booking/
├── backend/
│   ├── src/
│   │   ├── domain/           errors, constants, eventTiming (pure rules, no framework code)
│   │   ├── services/         AuthService, EventService, BookingService (all business logic)
│   │   ├── repositories/
│   │   │   ├── memory/       in-memory implementations (fast tests)
│   │   │   └── mongo/        Mongoose models + MongoDB implementations (production)
│   │   ├── security/         BcryptPasswordHasher, JwtTokenService
│   │   ├── validation/       zod schemas for every request
│   │   ├── middleware/       authenticate, requireRole, validate, errorHandler
│   │   ├── controllers/      thin HTTP adapters
│   │   ├── routes/           route tables
│   │   ├── container.js      composition root (the only place concrete classes are chosen)
│   │   ├── app.js            builds the Express app from a container
│   │   └── server.js         connects MongoDB, wires Mongo repositories, listens
│   ├── scripts/              seedAdmin.js, seedDemoEvents.js
│   └── tests/
│       ├── unit/             services, config, middleware
│       ├── integration/      HTTP specs per resource (supertest)
│       └── contract/         one repository spec, run against memory AND MongoDB
├── frontend/
│   └── src/
│       ├── api/              fetch client + resource services
│       ├── context/          Services (DI), Auth, Toast
│       ├── components/       EventTicket, BookingDialog, SearchFilters, dialogs, layout
│       ├── pages/            Events, MyBookings, AdminEvents, Login, Register
│       ├── hooks/ lib/       useAsync, formatting, client-side booking rules
│       └── test/             render helpers with injected fake services
├── docs/                     screenshots, TEST_REPORT.md
├── prompts/                  AI chat history (see "My AI Usage")
└── .github/workflows/ci.yml
```

### Request flow

```
HTTP → route → validate (zod) → authenticate / requireRole → controller → service → repository → MongoDB
                                                                         ↓
                                              domain errors → errorHandler → { error: { code, message, details? } }
```

### How SOLID shows up

| Principle | Where |
| --- | --- |
| **Single responsibility** | Controllers only translate HTTP. Services hold the rules. Repositories only persist. Validation, auth and error mapping are separate middleware. |
| **Open/closed** | New storage (e.g. PostgreSQL) means a new repository class plus one line in `container.js`; services don't change. |
| **Liskov substitution** | `tests/contract/repositoryContract.js` runs the same behavioural spec against the in-memory and MongoDB repositories, so either can stand in for the other. |
| **Interface segregation** | Each service gets only the collaborators it uses (`BookingService` never sees users or tokens). |
| **Dependency inversion** | Services receive repositories, a clock, a hasher and a token service through their constructors. Nothing in `services/` imports Mongoose or Express. |

The frontend follows the same idea. Pages get their API functions from a `ServicesContext`, so
tests inject fakes instead of mocking `fetch` or modules.

### Decisions worth calling out

- **No overselling under concurrency.** Booking decrements seats with one atomic
  `findOneAndUpdate({ _id, seatsAvailable: { $gte: n } }, { $inc: { seatsAvailable: -n } })`.
  Two people racing for the last seat can't both win, and this needs no replica-set transaction.
  If saving the booking then fails, the seats are released again.
- **Cancel exactly once.** Cancellation is an atomic `confirmed → cancelled` transition. Only the
  request that performs it returns seats, so double-clicks or parallel requests can't refund twice.
- **Price is frozen at booking time.** A booking stores `unitPrice`, `totalPrice` (calculated in
  paise to avoid floating-point errors) and a snapshot of the event's name, venue and date. Later edits
  don't rewrite history.
- **Time is injected.** Services use a `clock`, so "event has started" rules are tested
  deterministically, including the exact-start boundary.
- **Admins can't self-register.** `POST /api/auth/register` ignores any `role` field. Admins are
  created with `npm run seed:admin`.
- **Deleting events.** An event with confirmed bookings can't be deleted (409), so no customer
  loses a ticket silently. Cancel the bookings first.
- **Tokens are re-checked.** The auth middleware loads the user on every request, so deleted
  accounts or changed roles take effect immediately.

---

## API reference

All endpoints except register, login and health need `Authorization: Bearer <token>`.

Paged list responses add `nextCursor` and `hasMore` beside `events` or `bookings`.
Pass `nextCursor` back as `cursor` with the same filters to fetch the next page. The web app
requests 12 records per page; omitting `limit` keeps the full-list response for existing clients.

| Method | Path | Who | Body / query | Success |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/register` | anyone | `{ name, email, password }` (password ≥ 8) | 201 `{ token, user }` |
| POST | `/api/auth/login` | anyone | `{ email, password }` | 200 `{ token, user }` |
| GET | `/api/auth/me` | user | | 200 `{ user }` |
| GET | `/api/events` | user | optional `limit` (1–50), `cursor` | 200 `{ events }` (upcoming, soonest first); paging metadata included when `limit` is set |
| GET | `/api/events/search` | user | `q, venue, category, from, to, minPrice, maxPrice`; optional `limit`, `cursor` | 200 `{ events }`; paging metadata included when `limit` is set |
| GET | `/api/events/:id` | user | | 200 `{ event }` |
| POST | `/api/events` | admin | `{ code, name, venue, category, dateTime, price, seatsAvailable, description? }` | 201 `{ event }` |
| PUT | `/api/events/:id` | admin | any subset of the fields above | 200 `{ event }` |
| DELETE | `/api/events/:id` | admin | | 204 |
| POST | `/api/events/:id/add-seats` | admin | `{ seats }` (whole number ≥ 1) | 200 `{ event }` |
| POST | `/api/events/:id/book` | user | `{ tickets }` (whole number ≥ 1) | 201 `{ booking }` |
| GET | `/api/bookings/me` | user | optional `limit` (1–50), `cursor` | 200 `{ bookings }` (newest first); paging metadata included when `limit` is set |
| POST | `/api/bookings/:id/cancel` | owner | | 200 `{ booking }` |
| GET | `/api/health` | anyone | | 200 `{ status: "ok" }` |

Categories: `concert, conference, sports, theatre, comedy, workshop, other`.
Search notes: text filters are case-insensitive partial matches (regex characters are escaped). A
date-only `to` (e.g. `2030-03-31`) includes that whole day. Empty parameters are ignored.

**Errors** always look like this:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Validation failed", "details": [{ "field": "tickets", "message": "Number of tickets must be a whole number of at least 1" }] } }
```

| Status | Code | When |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` / `MALFORMED_JSON` | bad input |
| 401 | `UNAUTHORIZED` | missing, invalid or expired token; wrong credentials |
| 403 | `FORBIDDEN` | not an admin; cancelling someone else's booking |
| 404 | `NOT_FOUND` | unknown event, booking or route |
| 409 | `CONFLICT` | duplicate event code or email; already cancelled; deleting an event with bookings |
| 422 | `BUSINESS_RULE_VIOLATION` | not enough seats, sold out, event already started, event date in the past |

---

## Business rules and where they are enforced

| Rule (from the brief) | Enforced in | Tested in |
| --- | --- | --- |
| Unique event code on add **and** update | `EventService` + unique index (`MongoEventRepository`) | `EventService.test.js`, `events.api.test.js`, contract suite |
| Tickets: whole number ≥ 1 and ≤ seats available; seats unchanged on failure | zod schema + `BookingService` + atomic decrement | `BookingService.test.js`, `bookings.api.test.js`, contract suite (concurrency) |
| Past events can't be booked | `BookingService` via `hasStarted` | both booking specs |
| Booking record (user, event, tickets, total = price at booking × tickets, time, status) | `BookingService.bookTickets` | `BookingService.test.js` |
| Cancel: only the owner, only before start, returns seats, never twice | `BookingService.cancelBooking` + atomic `markCancelled` | both booking specs, contract suite |

---

## Run it locally

**Prerequisites:** Node.js 22 (see `.nvmrc`; 20.19+ works) and MongoDB. MongoDB can run locally
with Docker (`docker compose up -d`) or be a free MongoDB Atlas cluster.

### 1. Backend

```bash
cd backend
cp .env.example .env          # set MONGODB_URI and JWT_SECRET
npm install
npm run seed:admin            # creates the admin from ADMIN_EMAIL / ADMIN_PASSWORD in .env
npm run seed:demo             # optional: six upcoming demo events
npm run dev                   # http://localhost:4000/api/health
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173
```

In development, Vite forwards `/api` to `localhost:4000`, so no CORS setup is needed. For a
separately hosted API, set `VITE_API_URL` (see `frontend/.env.example`).

Log in as the seeded admin (default `admin@example.com` / `Admin@12345`) or register a normal account.

---

## Tests

```bash
cd backend  && npm test               # unit + API + in-memory contract tests
cd backend  && npm run test:coverage
cd frontend && npm test
cd frontend && npm run test:coverage

# Also run the repository contract suite against real MongoDB:
cd backend && MONGODB_TEST_URI=mongodb://127.0.0.1:27017/event_booking_test npm test
```

| Suite | Tests | Statements | Branches | Lines |
| --- | --- | --- | --- | --- |
| Backend | 154 passed (+17 MongoDB contract tests, run in CI) | 99.24% | 91% | 99.78% |
| Frontend | 66 passed | 96.36% | 90.82% | 98.09% |

The full report, with every test case and per-file coverage, is in
**[docs/TEST_REPORT.md](docs/TEST_REPORT.md)**. Coverage thresholds are enforced in both
`jest.config.js` and `vite.config.js`, so CI fails if coverage drops.

---

## CI/CD and deployment

`.github/workflows/ci.yml` runs on every push and pull request:

1. **Backend:** `npm ci` → ESLint → Jest with coverage, with a `mongo:7` service container, so the
   repository contract suite also runs against real MongoDB.
2. **Frontend:** `npm ci` → ESLint → Vitest with coverage → production build.
3. **Deploy (main only, after both pass):** calls the Render deploy hook for the API. Vercel
   deploys the frontend from its GitHub integration.

### MongoDB handshake error in GitHub Actions

The backend CI initially failed in the MongoDB contract tests with:

```text
MongooseServerSelectionError: Missing required sub-document 'driver' in the client metadata document
```

MongoDB rejected the driver's handshake because Jest's VM-based test runtime was not loading the
MongoDB driver's module metadata correctly with Node's default VM settings. This was a test-runtime
issue, not a missing database service or application-level booking bug. The backend job now sets
`NODE_OPTIONS: --experimental-vm-modules` in the
[GitHub Actions workflow](./.github/workflows/ci.yml), enabling the VM module support Jest needs so
the driver sends its required metadata. The MongoDB reachability check and contract tests then pass
against the `mongo:7` service.

Concurrency safeguards and the local HTTP demo are described in
[docs/CONCURRENCY.md](docs/CONCURRENCY.md). The demo is restricted to loopback API URLs and must
not be run against the live deployment.

**One-time setup**

1. **MongoDB Atlas:** create a free cluster and a database user, allow access from anywhere
   (`0.0.0.0/0`), and copy the connection string.
2. **Render (API):** New → Blueprint → select this repo (`render.yaml`). Set `MONGODB_URI` and
   `CORS_ORIGIN` (your Vercel URL). Copy the service's **Deploy Hook** URL into the GitHub repo
   secret `RENDER_DEPLOY_HOOK_URL`. Then run the admin seed once from the Render shell:
   `ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run seed:admin`.
3. **Vercel (web):** import the repo, set **Root Directory** to `frontend`, and add the environment
   variable `VITE_API_URL=https://<your-render-service>.onrender.com`. `vercel.json` handles SPA routing.

---

## Screenshots

| | |
| --- | --- |
| ![Login](docs/screenshots/01-login.png) Login | ![Events](docs/screenshots/02-events.png) Upcoming events |
| ![Booking](docs/screenshots/03-booking-dialog.png) Choosing tickets | ![Booked](docs/screenshots/04-booked-toast.png) Booking confirmed |
| ![Filters](docs/screenshots/05-search-filters.png) Search and filters | ![My bookings](docs/screenshots/06-my-bookings.png) My bookings |
| ![Cancel](docs/screenshots/07-cancel-confirm.png) Cancelling a booking | ![Admin](docs/screenshots/08-admin.png) Admin: manage events |
| ![New event](docs/screenshots/09-admin-new-event.png) Admin: new event | ![Add seats](docs/screenshots/10-admin-add-seats.png) Admin: add seats |
| ![Mobile](docs/screenshots/11-mobile-events.png) Mobile | |

---

## How this was built (TDD)

The commit history follows **Red → Green → Refactor**:

- `test(...)`: failing specs are committed first (Red). The suite fails because the behaviour
  doesn't exist yet.
- `feat(...)`: the smallest implementation that turns them green (Green).
- `refactor(...)`: structural improvements with all tests still green, e.g. centralising the
  "event has started" rule, or sharing category labels.

The backend was built inside-out: services against in-memory repositories first, then HTTP specs,
then a repository contract that the MongoDB adapters had to satisfy. The frontend followed the same
pattern for its rules, client, components and pages. A final `test(web)` commit added specs
written *after* the admin and events pages, to close coverage gaps; its commit message says so.

`git log --oneline` gives the full story.

---

## My AI Usage

### Tools used
- - **Claude (Anthropic), model Claude Opus 5.5, in the Claude app.** Used for almost all of the
  project: planning, the test-first build, CI, deployment guidance and docs.
- **GitHub Copilot in VS Code (inline completions).** Used for my later commits: cursor
  pagination and the concurrency verification (`1284618`), the MongoDB handshake write-up
  (`30fd8f0`) and the validation refactor (`7e6dcac`). Commit `1284618` was pushed without a
  co-author trailer; this note records it.

### How I used it
- I gave Claude the assessment PDF and asked it to explain its plan before building. I reviewed
  the proposed architecture and **changed the stack** from its suggestion (TypeScript + PostgreSQL)
  to **Node.js + Express + MongoDB with React**, which I'm more comfortable defending.
- Claude then generated most of the code and tests in one working session, following the TDD
  loop: it wrote failing specs, committed them, implemented until green, and refactored. It ran the
  test suites itself at each step.
- It wrote the MongoDB repositories, the shared repository contract suite, the CI workflow,
  the deployment configs, and generated the screenshots (Playwright) and the test report from real
  test runs.
- Every commit where AI was involved carries a `Co-authored-by: Claude Opus 5.5` trailer, as the
  brief requires.
- The complete, unedited chat history is in [`prompts/`](prompts/).

### Reflection

I chose Node.js, Express, MongoDB and React because I have prior experience with the MERN stack.
That let me focus on the design and testing instead of learning a new framework under a deadline.

The hardest part for me was the CI/CD pipeline and the test setup. When the MongoDB contract
tests failed in GitHub Actions, I worked through the error until I found the real cause, a
driver handshake problem in Jest's test runtime, and fixed it in the workflow. I also reviewed
the generated code and added cursor pagination and part of the concurrency proof myself, with
help from GitHub Copilot.

My earlier work on a resource management system for an IT company helped a lot. I already
understood the shape of this kind of application: users, roles, bookable resources and the
rules around them.

With one more week, I would test the features more rigorously, write more supporting
documentation so someone new can understand the project quickly, and do a more thorough review
of the code.