require('dotenv').config({ path: require('node:path').resolve(__dirname, '../.env') });
const { randomUUID } = require('node:crypto');
const { performance } = require('node:perf_hooks');

const API_BASE_URL = process.env.DEMO_API_URL || 'http://127.0.0.1:4000';
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

const positiveInteger = (name, fallback, max = 1000) => {
  const value = Number(process.env[name] || fallback);
  if (!Number.isInteger(value) || value < 1 || value > max) {
    throw new Error(`${name} must be a whole number between 1 and ${max}`);
  }
  return value;
};

const requireSuccess = async (response, label) => {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`${label} failed (${response.status}): ${payload.error?.message || 'Unknown API error'}`);
  }
  return payload;
};

const run = async () => {
  const apiUrl = new URL(API_BASE_URL);
  if (
    apiUrl.protocol !== 'http:' ||
    !LOOPBACK_HOSTS.has(apiUrl.hostname) ||
    apiUrl.pathname !== '/' ||
    apiUrl.username ||
    apiUrl.password ||
    apiUrl.search ||
    apiUrl.hash
  ) {
    throw new Error('Safety check: the demo only runs against an HTTP loopback API (localhost/127.0.0.1).');
  }
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env for a local admin account.');
  }

  const requestCount = positiveInteger('DEMO_REQUESTS', 200);
  const seats = positiveInteger('DEMO_SEATS', 50);
  const baseUrl = apiUrl.origin;

  const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }),
  });
  const admin = await requireSuccess(loginResponse, 'Admin login');

  const users = await Promise.all(
    Array.from({ length: requestCount }, async () => {
      const password = `Demo-${randomUUID()}-Aa1!`;
      const response = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Local concurrency demo buyer',
          email: `demo-${randomUUID()}@example.test`,
          password,
        }),
      });
      return requireSuccess(response, 'Demo user registration');
    }),
  );

  const eventResponse = await fetch(`${baseUrl}/api/events`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${admin.token}`,
    },
    body: JSON.stringify({
      code: `DEMO-${randomUUID().slice(0, 8)}`,
      name: 'Local concurrency demonstration',
      venue: 'Local test venue',
      category: 'concert',
      dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      price: 1,
      seatsAvailable: seats,
      description: 'Temporary local-only concurrency test event',
    }),
  });
  const { event } = await requireSuccess(eventResponse, 'Demo event creation');

  const startedAt = performance.now();
  const results = await Promise.all(
    users.map(async ({ token }) => {
      try {
        const response = await fetch(`${baseUrl}/api/events/${event.id}/book`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ tickets: 1 }),
        });
        const payload = await response.json().catch(() => ({}));
        return { status: response.status, payload };
      } catch (error) {
        return { status: 0, error };
      }
    }),
  );
  const durationSeconds = (performance.now() - startedAt) / 1000;

  const statusCounts = results.reduce(
    (counts, result) => {
      if (result.status === 201) counts.booked += 1;
      else if (result.status === 422) counts.rejected += 1;
      else counts.errors += 1;
      return counts;
    },
    { booked: 0, rejected: 0, errors: 0 },
  );
  const eventLookup = await fetch(`${baseUrl}/api/events/${event.id}`, {
    headers: { Authorization: `Bearer ${users[0].token}` },
  });
  const currentEvent = (await requireSuccess(eventLookup, 'Demo event lookup')).event;
  const consistent = statusCounts.booked + statusCounts.rejected === requestCount &&
    statusCounts.errors === 0 &&
    currentEvent.seatsAvailable === seats - statusCounts.booked;

  const rows = [
    ['Requests sent', requestCount],
    ['Booked (201)', statusCounts.booked],
    ['Rejected (422)', statusCounts.rejected],
    ['Errors', statusCounts.errors],
    ['Seats left', currentEvent.seatsAvailable],
    ['Time taken', `${durationSeconds.toFixed(2)}s`],
  ];
  console.log(`Local concurrency run for event ${event.code}`);
  rows.forEach(([label, value]) => console.log(`${label.padEnd(20)}${value}`));
  console.log(consistent ? 'Result: OK — no overselling observed.' : 'Result: FAILED — counts or remaining seats are inconsistent.');

  if (!consistent) process.exitCode = 1;
};

run().catch((error) => {
  console.error(`Concurrency demo failed: ${error.message}`);
  process.exitCode = 1;
});
