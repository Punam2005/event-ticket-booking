# Concurrency demonstration

This repository includes correctness tests and a local HTTP demonstration for simultaneous bookings.
These exercise the existing seat reservation and cancellation guards; they do not claim a new
implementation was written test-first.

## What is verified

- The in-memory API integration test sends 200 simultaneous one-ticket booking requests for 50 seats:
  exactly 50 must be accepted and 150 rejected with HTTP 422. It also checks mixed 1-, 2- and
  3-ticket requests never reserve more than the event has.
- The repository contract runs against both in-memory storage and the real MongoDB service in CI.
  It attempts 200 concurrent one-seat decrements against 50 seats.
- Twenty simultaneous service-level cancellation attempts for one booking must produce one success
  and restore its seats only once. The service-level check uses the real Mongo repositories when
  `MONGODB_TEST_URI` is set in CI.

MongoDB's reservation repository uses one conditional `findOneAndUpdate`: the update matches only
when `seatsAvailable >= requestedTickets` and decrements those seats in the same atomic operation.
Concurrent requests therefore cannot both reserve the same remaining seat. Cancellation uses a
conditional `confirmed → cancelled` update; the service returns seats only when that transition wins.
Neither operation requires a multi-document transaction for these specific invariants.

## Run a local HTTP demonstration

**Do not run this against Render or any production database.** The script refuses non-loopback hosts.
It registers test accounts and creates a test event in the local API database. Reset that local
database afterwards if you want to remove the test data.

1. Start a local MongoDB and configure `backend/.env` with its `MONGODB_URI`, plus a local admin
   `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
2. From `backend`, run `npm run seed:admin`, then start the API with `npm start`.
3. In another terminal, from `backend`, run `npm run demo:concurrency`.

The script defaults to 200 users/requests and 50 seats. Set `DEMO_REQUESTS` and `DEMO_SEATS` to
positive values up to 1000 to change those counts. To use a different local port, set
`DEMO_API_URL=http://127.0.0.1:<port>`; remote hosts are deliberately rejected.

## Observed local run

Observed on 2026-12-13 against the local API and a temporary Docker `mongo:7` database
(Node.js v22.12.0):

| Measure | Result |
| --- | ---: |
| Requests sent | 200 |
| Booked (201) | 50 |
| Rejected (422) | 150 |
| Errors | 0 |
| Seats left | 0 |
| Time taken | 3.64s |

This is one local run only. Elapsed time varies by machine and is not a performance guarantee.
