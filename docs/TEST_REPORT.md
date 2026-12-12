# Test report

Generated on 2026-12-12 by running the suites locally:

```bash
cd backend && npm run test:coverage -- --verbose
cd frontend && npm run test:coverage -- --reporter=verbose
```

## Summary

| Suite | Tests | Result | Statements | Branches | Lines |
| --- | --- | --- | --- | --- | --- |
| Backend (Jest + Supertest) | 143 passed, 14 skipped* | ✅ | 99.35% | 90.25% | 100% |
| Frontend (Vitest + Testing Library) | 64 passed | ✅ | 96.18% | 90.22% | 98.01% |

\* The 14 skipped tests are the **MongoDB repository contract suite**. It runs the exact same
specs as the in-memory contract suite, but against a real MongoDB, and only when
`MONGODB_TEST_URI` is set. In CI (GitHub Actions) a `mongo:7` service container is started and
these tests run on every push; locally, start MongoDB (`docker compose up -d`) and run:

```bash
cd backend && MONGODB_TEST_URI=mongodb://127.0.0.1:27017/event_booking_test npm test
```

Without a database, the MongoDB adapters are excluded from the coverage figures above
rather than counted as uncovered.

## Backend

```text
Test Suites: 1 skipped, 9 passed, 9 of 10 total
Tests:       14 skipped, 143 passed, 157 total
Time:        1.719 s, estimated 2 s
```

<details>
<summary>All backend test cases</summary>

```text
PASS tests/contract/memory.contract.test.js
  ✓ UserRepository › creates and finds users by id and email
  ✓ UserRepository › returns null for unknown or malformed ids
  ✓ UserRepository › enforces unique emails at the storage level
  ✓ EventRepository › creates events with a string id and Date dateTime
  ✓ EventRepository › enforces unique codes at the storage level
  ✓ EventRepository › updates, and returns null when updating an unknown id
  ✓ EventRepository › deletes and reports whether something was deleted
  ✓ EventRepository › searches with every criterion, sorted by date
  ✓ EventRepository › never oversells when seats are decremented concurrently
  ✓ EventRepository › increments seats and returns null for unknown events
  ✓ BookingRepository › creates bookings and finds them by id
  ✓ BookingRepository › lists a user's bookings newest first
  ✓ BookingRepository › cancels a confirmed booking exactly once, even concurrently
  ✓ BookingRepository › counts confirmed bookings for an event
SKIP tests/contract/mongo.contract.test.js
  ○ MongoDB repositories › UserRepository › creates and finds users by id and email
  ○ MongoDB repositories › UserRepository › returns null for unknown or malformed ids
  ○ MongoDB repositories › UserRepository › enforces unique emails at the storage level
  ○ MongoDB repositories › EventRepository › creates events with a string id and Date dateTime
  ○ MongoDB repositories › EventRepository › enforces unique codes at the storage level
  ○ MongoDB repositories › EventRepository › updates, and returns null when updating an unknown id
  ○ MongoDB repositories › EventRepository › deletes and reports whether something was deleted
  ○ MongoDB repositories › EventRepository › searches with every criterion, sorted by date
  ○ MongoDB repositories › EventRepository › never oversells when seats are decremented concurrently
  ○ MongoDB repositories › EventRepository › increments seats and returns null for unknown events
  ○ MongoDB repositories › BookingRepository › creates bookings and finds them by id
  ○ MongoDB repositories › BookingRepository › lists a user's bookings newest first
  ○ MongoDB repositories › BookingRepository › cancels a confirmed booking exactly once, even concurrently
  ○ MongoDB repositories › BookingRepository › counts confirmed bookings for an event
PASS tests/integration/auth.api.test.js
  ✓ POST /api/auth/register › registers a user and returns 201 with a token
  ✓ POST /api/auth/register › ignores any attempt to self-assign the admin role
  ✓ POST /api/auth/register › returns 400 for missing name
  ✓ POST /api/auth/register › returns 400 for invalid email
  ✓ POST /api/auth/register › returns 400 for short password
  ✓ POST /api/auth/register › returns 409 when the email is already registered
  ✓ POST /api/auth/login › returns 200 and a token for valid credentials
  ✓ POST /api/auth/login › returns 401 for a wrong password
  ✓ POST /api/auth/login › returns 400 when the body is incomplete
  ✓ platform behaviour › exposes a health check
  ✓ platform behaviour › returns a JSON 404 for unknown routes
  ✓ platform behaviour › returns 400 for malformed JSON
PASS tests/integration/bookings.api.test.js
  ✓ POST /api/events/:id/book › books tickets and decreases seats (201)
  ✓ POST /api/events/:id/book › rejects zero tickets with 400 and leaves seats unchanged
  ✓ POST /api/events/:id/book › rejects negative tickets with 400 and leaves seats unchanged
  ✓ POST /api/events/:id/book › rejects fractional tickets with 400 and leaves seats unchanged
  ✓ POST /api/events/:id/book › rejects a string tickets with 400 and leaves seats unchanged
  ✓ POST /api/events/:id/book › rejects missing tickets with 400 and leaves seats unchanged
  ✓ POST /api/events/:id/book › rejects more tickets than available with 422
  ✓ POST /api/events/:id/book › rejects a past event with 422
  ✓ POST /api/events/:id/book › returns 404 for an unknown event
  ✓ POST /api/events/:id/book › requires authentication
  ✓ GET /api/bookings/me › returns only the caller's bookings
  ✓ POST /api/bookings/:id/cancel › cancels the booking and returns seats
  ✓ POST /api/bookings/:id/cancel › returns 403 when cancelling someone else's booking
  ✓ POST /api/bookings/:id/cancel › returns 409 when cancelling twice
  ✓ POST /api/bookings/:id/cancel › returns 422 after the event has started
  ✓ POST /api/bookings/:id/cancel › returns 404 for an unknown booking
PASS tests/integration/events.api.test.js
  ✓ authentication & authorisation › returns 401 without a token
  ✓ authentication & authorisation › returns 401 for a tampered token
  ✓ authentication & authorisation › returns 401 when the token belongs to a user that no longer exists
  ✓ authentication & authorisation › returns 403 for a non-admin calling post /api/events
  ✓ authentication & authorisation › returns 403 for a non-admin calling put /api/events/some-id
  ✓ authentication & authorisation › returns 403 for a non-admin calling delete /api/events/some-id
  ✓ authentication & authorisation › returns 403 for a non-admin calling post /api/events/some-id/add-seats
  ✓ authentication & authorisation › GET /api/auth/me returns the current user
  ✓ POST /api/events › creates an event (201)
  ✓ POST /api/events › rejects a duplicate code with 409
  ✓ POST /api/events › returns 400 for an unknown category
  ✓ POST /api/events › returns 400 for a negative price
  ✓ POST /api/events › returns 400 for fractional seats
  ✓ POST /api/events › returns 400 for an invalid date
  ✓ POST /api/events › returns 400 for a missing name
  ✓ POST /api/events › returns 422 for a date in the past
  ✓ GET /api/events › lists upcoming events for any logged-in user
  ✓ GET /api/events/search › searches by name
  ✓ GET /api/events/search › searches by venue and category
  ✓ GET /api/events/search › coerces price and date range query strings
  ✓ GET /api/events/search › rejects an inverted price range
  ✓ GET /api/events/search › rejects an inverted date range
  ✓ GET /api/events/search › treats empty query params as "no filter"
  ✓ GET /api/events/:id › returns a single event
  ✓ GET /api/events/:id › returns 404 for an unknown id
  ✓ PUT /api/events/:id › updates the given fields
  ✓ PUT /api/events/:id › rejects an empty update body
  ✓ PUT /api/events/:id › rejects a code already used by another event (409)
  ✓ PUT /api/events/:id › returns 404 for an unknown id
  ✓ DELETE /api/events/:id › deletes the event (204)
  ✓ DELETE /api/events/:id › refuses to delete an event that has confirmed bookings (409)
  ✓ POST /api/events/:id/add-seats › adds seats to the event
  ✓ POST /api/events/:id/add-seats › rejects 0 seats with 400
  ✓ POST /api/events/:id/add-seats › rejects -5 seats with 400
  ✓ POST /api/events/:id/add-seats › rejects 1.5 seats with 400
  ✓ POST /api/events/:id/add-seats › rejects "ten" seats with 400
PASS tests/unit/config/env.test.js
  ✓ applies sensible defaults
  ✓ parses a comma separated CORS list and numeric port
  ✓ requires a database URI
  ✓ refuses to start in production without a strong JWT secret
  ✓ falls back to a development secret outside production
PASS tests/unit/middleware/errorHandler.test.js
  ✓ hides unexpected errors behind a generic 500 and logs them
  ✓ refuses to start without a secret
  ✓ rejects tokens signed with a different secret
PASS tests/unit/services/AuthService.test.js
  ✓ register › creates a user with the "user" role and returns a token
  ✓ register › never exposes the password hash
  ✓ register › stores a hash rather than the plain password
  ✓ register › rejects an email that is already registered (case-insensitive)
  ✓ register › issues a token that encodes the user id and role
  ✓ getUserById › returns the public view of an existing user
  ✓ getUserById › returns null for an unknown id
  ✓ login › returns a token for valid credentials
  ✓ login › rejects a wrong password with a generic message
  ✓ login › rejects an unknown email with the same generic message
PASS tests/unit/services/BookingService.test.js
  ✓ bookTickets › reduces seats available by the number of tickets
  ✓ bookTickets › stores a confirmed booking with user, event, tickets, total price and time
  ✓ bookTickets › keeps the price paid even if the ticket price changes later
  ✓ bookTickets › allows booking exactly the remaining seats
  ✓ bookTickets › rejects 0 tickets and leaves seats unchanged
  ✓ bookTickets › rejects -1 tickets and leaves seats unchanged
  ✓ bookTickets › rejects 1.5 tickets and leaves seats unchanged
  ✓ bookTickets › rejects NaN tickets and leaves seats unchanged
  ✓ bookTickets › rejects more tickets than seats available and leaves seats unchanged
  ✓ bookTickets › rejects booking a sold-out event
  ✓ bookTickets › rejects booking an event that has already started
  ✓ bookTickets › throws NotFoundError for an unknown event
  ✓ bookTickets › fails safely when seats run out between the check and the update (race)
  ✓ bookTickets › returns the seats if storing the booking fails
  ✓ listForUser › returns only the user's bookings, newest first, with cancellability
  ✓ listForUser › marks bookings as not cancellable once the event has started
  ✓ cancelBooking › marks the booking cancelled and returns its tickets to the event
  ✓ cancelBooking › forbids cancelling somebody else’s booking
  ✓ cancelBooking › rejects cancelling the same booking twice
  ✓ cancelBooking › rejects cancelling after the event has started
  ✓ cancelBooking › uses the current event time if the admin rescheduled the event
  ✓ cancelBooking › does not return seats twice if a concurrent cancel wins the race
  ✓ cancelBooking › throws NotFoundError for an unknown booking
PASS tests/unit/services/EventService.test.js
  ✓ createEvent › stores the event and returns it with an id
  ✓ createEvent › normalises the event code to trimmed upper case
  ✓ createEvent › rejects a duplicate event code with a clear error
  ✓ createEvent › rejects an event scheduled in the past
  ✓ listUpcoming › returns only future events, soonest first
  ✓ search › matches part of the name, case-insensitively
  ✓ search › filters by venue
  ✓ search › filters by category
  ✓ search › filters by date range (inclusive)
  ✓ search › filters by price range (inclusive)
  ✓ search › combines filters
  ✓ search › never returns events that have already started
  ✓ search › treats regex characters in text filters literally
  ✓ getEvent › throws NotFoundError for an unknown id
  ✓ updateEvent › updates only the supplied fields
  ✓ updateEvent › allows keeping the same code
  ✓ updateEvent › rejects changing the code to one used by another event
  ✓ updateEvent › rejects moving the event into the past
  ✓ updateEvent › throws NotFoundError for an unknown id
  ✓ deleteEvent › removes an event without active bookings
  ✓ deleteEvent › refuses to delete an event that has confirmed bookings
  ✓ deleteEvent › throws NotFoundError for an unknown id
  ✓ addSeats › increases the seats available by the given amount
  ✓ addSeats › throws NotFoundError for an unknown id
```
</details>

<details>
<summary>Backend coverage by file</summary>

```text
-------------------------------|---------|----------|---------|---------|-------------------
File                           | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------------------|---------|----------|---------|---------|-------------------
All files                      |   99.35 |    90.25 |   98.36 |     100 |                   
 src                           |   93.33 |    66.66 |   66.66 |     100 |                   
  app.js                       |   94.11 |       80 |     100 |     100 | 15                
  container.js                 |    92.3 |        0 |      50 |     100 | 18                
 src/config                    |     100 |    89.47 |     100 |     100 |                   
  env.js                       |     100 |    89.47 |     100 |     100 | 10,15             
 src/controllers               |     100 |      100 |     100 |     100 |                   
  AuthController.js            |     100 |      100 |     100 |     100 |                   
  BookingController.js         |     100 |      100 |     100 |     100 |                   
  EventController.js           |     100 |      100 |     100 |     100 |                   
 src/domain                    |     100 |        0 |     100 |     100 |                   
  constants.js                 |     100 |      100 |     100 |     100 |                   
  errors.js                    |     100 |        0 |     100 |     100 | 22-46             
  eventTiming.js               |     100 |      100 |     100 |     100 |                   
 src/middleware                |     100 |    95.83 |     100 |     100 |                   
  auth.js                      |     100 |      100 |     100 |     100 |                   
  errorHandler.js              |     100 |      100 |     100 |     100 |                   
  validate.js                  |     100 |       90 |     100 |     100 | 20                
 src/repositories/memory       |     100 |    96.77 |     100 |     100 |                   
  InMemoryBookingRepository.js |     100 |      100 |     100 |     100 |                   
  InMemoryEventRepository.js   |     100 |    94.11 |     100 |     100 | 65                
  InMemoryUserRepository.js    |     100 |      100 |     100 |     100 |                   
  index.js                     |     100 |      100 |     100 |     100 |                   
 src/routes                    |     100 |      100 |     100 |     100 |                   
  authRoutes.js                |     100 |      100 |     100 |     100 |                   
  bookingRoutes.js             |     100 |      100 |     100 |     100 |                   
  eventRoutes.js               |     100 |      100 |     100 |     100 |                   
  index.js                     |     100 |      100 |     100 |     100 |                   
 src/security                  |     100 |       60 |     100 |     100 |                   
  BcryptPasswordHasher.js      |     100 |        0 |     100 |     100 | 5                 
  JwtTokenService.js           |     100 |      100 |     100 |     100 |                   
 src/services                  |     100 |       98 |     100 |     100 |                   
  AuthService.js               |     100 |      100 |     100 |     100 |                   
  BookingService.js            |     100 |    96.15 |     100 |     100 | 82                
  EventService.js              |     100 |      100 |     100 |     100 |                   
 src/utils                     |   66.66 |      100 |       0 |     100 |                   
  escapeRegex.js               |   66.66 |      100 |       0 |     100 |                   
 src/validation                |     100 |    92.85 |     100 |     100 |                   
  authSchemas.js               |     100 |      100 |     100 |     100 |                   
  bookingSchemas.js            |     100 |      100 |     100 |     100 |                   
  eventSchemas.js              |     100 |    92.85 |     100 |     100 | 56                
-------------------------------|---------|----------|---------|---------|-------------------

=============================== Coverage summary ===============================
Statements   : 99.35% ( 465/468 )
Branches     : 90.25% ( 139/154 )
Functions    : 98.36% ( 120/122 )
Lines        : 100% ( 416/416 )
================================================================================
```
</details>

## Frontend

```text
Test Files  15 passed (15)
Tests  64 passed (64)
```

<details>
<summary>All frontend test cases</summary>

```text
 ✓ src/pages/RegisterPage.test.jsx > RegisterPage > creates the account and signs the user in 379ms
 ✓ src/pages/RegisterPage.test.jsx > RegisterPage > checks password length before calling the API 179ms
 ✓ src/pages/RegisterPage.test.jsx > RegisterPage > shows field errors returned by the API 188ms
 ✓ src/pages/RegisterPage.test.jsx > RegisterPage > shows a conflict message for an existing email 179ms
 ✓ src/pages/AdminEventsPage.test.jsx > AdminEventsPage > lists events with their seat status 88ms
 ✓ src/pages/AdminEventsPage.test.jsx > AdminEventsPage > creates an event 380ms
 ✓ src/pages/AdminEventsPage.test.jsx > AdminEventsPage > edits an event 163ms
 ✓ src/pages/AdminEventsPage.test.jsx > AdminEventsPage > adds seats 64ms
 ✓ src/pages/AdminEventsPage.test.jsx > AdminEventsPage > rejects an invalid seat count without calling the API 65ms
 ✓ src/pages/AdminEventsPage.test.jsx > AdminEventsPage > deletes an event after confirmation 47ms
 ✓ src/pages/AdminEventsPage.test.jsx > AdminEventsPage > keeps the dialog open with the reason when deletion is refused 46ms
 ✓ src/pages/EventsPage.test.jsx > EventsPage > lists upcoming events 143ms
 ✓ src/pages/EventsPage.test.jsx > EventsPage > uses the search endpoint once filters are applied 114ms
 ✓ src/pages/EventsPage.test.jsx > EventsPage > books tickets, updates seats left and confirms 131ms
 ✓ src/pages/EventsPage.test.jsx > EventsPage > explains an empty result and offers a retry on failure 45ms
 ✓ src/components/SearchFilters.test.jsx > SearchFilters > searches with every filled-in field 405ms
 ✓ src/components/SearchFilters.test.jsx > SearchFilters > leaves out empty fields 67ms
 ✓ src/components/SearchFilters.test.jsx > SearchFilters > applies a category chip immediately 25ms
 ✓ src/components/SearchFilters.test.jsx > SearchFilters > blocks an inverted price range with a message 103ms
 ✓ src/components/SearchFilters.test.jsx > SearchFilters > clears all filters 54ms
 ✓ src/components/EventFormDialog.test.jsx > EventFormDialog > submits a new event with typed numbers and an ISO date 491ms
 ✓ src/components/EventFormDialog.test.jsx > EventFormDialog > pre-fills the form when editing and saves changes 97ms
 ✓ src/components/EventFormDialog.test.jsx > EventFormDialog > requires the mandatory fields before calling the API 26ms
 ✓ src/components/EventFormDialog.test.jsx > EventFormDialog > shows a duplicate-code error from the server next to the form 28ms
 ✓ src/pages/LoginPage.test.jsx > LoginPage > logs in and goes to the events page 312ms
 ✓ src/pages/LoginPage.test.jsx > LoginPage > shows the server message when credentials are wrong 143ms
 ✓ src/pages/LoginPage.test.jsx > LoginPage > links to registration 11ms
 ✓ src/components/BookingDialog.test.jsx > BookingDialog > starts at one ticket and shows the total 68ms
 ✓ src/components/BookingDialog.test.jsx > BookingDialog > updates the total as tickets are added, up to the seats available 68ms
 ✓ src/components/BookingDialog.test.jsx > BookingDialog > rejects a typed count above the seats available 42ms
 ✓ src/components/BookingDialog.test.jsx > BookingDialog > confirms the chosen number of tickets 45ms
 ✓ src/components/BookingDialog.test.jsx > BookingDialog > shows the server error if booking fails 31ms
 ✓ src/components/BookingDialog.test.jsx > BookingDialog > closes on cancel 21ms
 ✓ src/App.test.jsx > App routing and session > sends a visitor without a session to the login page 134ms
 ✓ src/App.test.jsx > App routing and session > restores a stored session and shows admin navigation to admins 42ms
 ✓ src/App.test.jsx > App routing and session > discards an invalid stored token 18ms
 ✓ src/App.test.jsx > App routing and session > logs out back to the login page 73ms
 ✓ src/App.test.jsx > App routing and session > keeps logged-in users away from the login form and shows a 404 for unknown pages 23ms
 ✓ src/pages/MyBookingsPage.test.jsx > MyBookingsPage > lists bookings and only offers Cancel when allowed 120ms
 ✓ src/pages/MyBookingsPage.test.jsx > MyBookingsPage > asks for confirmation, cancels, and shows the new status 64ms
 ✓ src/pages/MyBookingsPage.test.jsx > MyBookingsPage > invites the user to browse events when there are no bookings 13ms
 ✓ src/components/EventTicket.test.jsx > EventTicket > shows the event details 111ms
 ✓ src/components/EventTicket.test.jsx > EventTicket > calls onBook with the event when "Book" is pressed 48ms
 ✓ src/components/EventTicket.test.jsx > EventTicket > warns when only a few seats remain 8ms
 ✓ src/components/EventTicket.test.jsx > EventTicket > disables booking when the event is sold out 9ms
 ✓ src/components/EventTicket.test.jsx > EventTicket > disables booking when the event has already started 7ms
 ✓ src/components/ProtectedRoute.test.jsx > ProtectedRoute > sends logged-out visitors to the login page 57ms
 ✓ src/components/ProtectedRoute.test.jsx > ProtectedRoute > renders children for a logged-in user 5ms
 ✓ src/components/ProtectedRoute.test.jsx > ProtectedRoute > keeps non-admins out of admin pages 8ms
 ✓ src/components/ProtectedRoute.test.jsx > ProtectedRoute > lets admins into admin pages 4ms
 ✓ src/api/client.test.js > api client > sends JSON with the bearer token and returns the parsed body 4ms
 ✓ src/api/client.test.js > api client > omits the auth header when logged out and encodes query params 1ms
 ✓ src/api/client.test.js > api client > returns null for 204 responses 1ms
 ✓ src/api/client.test.js > api client > throws an ApiError carrying the server message, status and field details 1ms
 ✓ src/api/client.test.js > api client > notifies the app when the session is no longer valid (401) 2ms
 ✓ src/api/client.test.js > api client > reports network failures in plain language 0ms
 ✓ src/api/services.test.js > createServices > maps each use case to the right endpoint and unwraps the payload 5ms
 ✓ src/lib/format.test.js > format > formats rupees with Indian digit grouping 2ms
 ✓ src/lib/format.test.js > format > splits a date into stub-friendly parts 6ms
 ✓ src/lib/format.test.js > format > converts an ISO date to a datetime-local input value in local time 1ms
 ✓ src/lib/eventRules.test.js > eventRules > detects a sold out event 2ms
 ✓ src/lib/eventRules.test.js > eventRules > treats an event starting right now as started 1ms
 ✓ src/lib/eventRules.test.js > eventRules > explains why booking is blocked, preferring "started" over "sold out" 0ms
 ✓ src/lib/eventRules.test.js > eventRules > caps the ticket picker at the seats available and a per-order limit 0ms
```
</details>

<details>
<summary>Frontend coverage by file</summary>

```text
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   96.18 |    90.22 |   95.26 |   98.01 |                   
 src               |   83.33 |       75 |     100 |     100 |                   
  App.jsx          |   83.33 |       75 |     100 |     100 | 15                
 src/api           |   93.33 |    82.75 |   88.23 |   95.55 |                   
  client.js        |   91.42 |     92.3 |   72.72 |   96.66 | 56                
  services.js      |      96 |        0 |   95.65 |   93.33 | 31                
 src/components    |   95.89 |    95.07 |    96.1 |   97.86 |                   
  ...atsDialog.jsx |   88.23 |      100 |     100 |   86.66 | 21-22             
  ...ingDialog.jsx |    87.5 |    83.33 |   85.71 |   96.42 | 66                
  ...ormDialog.jsx |   98.27 |      100 |      95 |     100 |                   
  Modal.jsx        |     100 |       60 |     100 |     100 | 15-26             
  ...chFilters.jsx |      96 |       95 |   96.15 |   97.67 | 99                
 src/context       |   93.22 |    77.27 |   94.73 |     100 |                   
  AuthContext.jsx  |   96.96 |     90.9 |     100 |     100 | 52                
  ...esContext.jsx |   85.71 |       50 |     100 |     100 | 12                
  ToastContext.jsx |   89.47 |    66.66 |      80 |     100 | 20,32-44          
 src/hooks         |     100 |       50 |     100 |     100 |                   
  useAsync.js      |     100 |       50 |     100 |     100 | 18-20             
 src/lib           |   97.82 |    91.66 |     100 |   97.22 |                   
  categories.js    |     100 |       50 |     100 |     100 | 12                
  session.js       |   88.88 |      100 |     100 |   88.88 | 9                 
 src/pages         |   98.59 |    90.42 |   96.42 |   98.29 |                   
  ...ventsPage.jsx |     100 |     91.3 |     100 |     100 | 29-74             
  EventsPage.jsx   |   95.23 |    88.88 |    87.5 |   94.44 | 80                
  ...kingsPage.jsx |   95.83 |     86.2 |    90.9 |   94.73 | 120               
-------------------|---------|----------|---------|---------|-------------------
```
</details>
