const request = require('supertest');
const { buildTestApp } = require('../helpers/testApp');
const { createUserWithToken } = require('../helpers/auth');

const payload = (overrides = {}) => ({
  code: 'JAZZ-24',
  name: 'Jazz by the Lake',
  venue: 'Rabindra Mandap, Bhubaneswar',
  category: 'concert',
  dateTime: '2030-02-10T18:00:00.000Z',
  price: 350,
  seatsAvailable: 120,
  ...overrides,
});

describe('Events API', () => {
  let ctx;
  let admin;
  let user;

  beforeEach(async () => {
    ctx = buildTestApp();
    ({ auth: admin } = await createUserWithToken(ctx, { role: 'admin' }));
    ({ auth: user } = await createUserWithToken(ctx));
  });

  const api = () => request(ctx.app);
  const createEvent = (overrides) => api().post('/api/events').set('Authorization', admin).send(payload(overrides));

  describe('authentication & authorisation', () => {
    it('returns 401 without a token', async () => {
      const res = await api().get('/api/events');
      expect(res.status).toBe(401);
    });

    it('returns 401 for a tampered token', async () => {
      const res = await api().get('/api/events').set('Authorization', 'Bearer abc.def.ghi');
      expect(res.status).toBe(401);
    });

    it('returns 401 when the token belongs to a user that no longer exists', async () => {
      const ghostToken = ctx.container.tokenService.issue({ id: 'ghost', role: 'admin' });
      const res = await api().get('/api/events').set('Authorization', `Bearer ${ghostToken}`);
      expect(res.status).toBe(401);
    });

    it.each([
      ['post', '/api/events'],
      ['put', '/api/events/some-id'],
      ['delete', '/api/events/some-id'],
      ['post', '/api/events/some-id/add-seats'],
    ])('returns 403 for a non-admin calling %s %s', async (method, url) => {
      const res = await api()[method](url).set('Authorization', user).send({});
      expect(res.status).toBe(403);
    });

    it('GET /api/auth/me returns the current user', async () => {
      const res = await api().get('/api/auth/me').set('Authorization', user);
      expect(res.status).toBe(200);
      expect(res.body.user.role).toBe('user');
    });
  });

  describe('POST /api/events', () => {
    it('creates an event (201)', async () => {
      const res = await createEvent();

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({ code: 'JAZZ-24', seatsAvailable: 120, price: 350 });
      expect(res.body.event.id).toEqual(expect.any(String));
    });

    it('rejects a duplicate code with 409', async () => {
      await createEvent();
      const res = await createEvent({ name: 'Another' });

      expect(res.status).toBe(409);
      expect(res.body.error.message).toBe("Event code 'JAZZ-24' already exists");
    });

    it.each([
      ['an unknown category', { category: 'circus-ish' }, 'category'],
      ['a negative price', { price: -1 }, 'price'],
      ['fractional seats', { seatsAvailable: 2.5 }, 'seatsAvailable'],
      ['an invalid date', { dateTime: 'someday' }, 'dateTime'],
      ['a missing name', { name: '' }, 'name'],
    ])('returns 400 for %s', async (_label, overrides, field) => {
      const res = await createEvent(overrides);

      expect(res.status).toBe(400);
      expect(res.body.error.details).toEqual(expect.arrayContaining([expect.objectContaining({ field })]));
    });

    it('returns 422 for a date in the past', async () => {
      const res = await createEvent({ dateTime: '2020-01-01T00:00:00Z' });
      expect(res.status).toBe(422);
    });
  });

  describe('GET /api/events', () => {
    it('lists upcoming events for any logged-in user', async () => {
      await createEvent({ code: 'EV-B', dateTime: '2030-05-01T10:00:00Z' });
      await createEvent({ code: 'EV-A', dateTime: '2030-03-01T10:00:00Z' });

      const res = await api().get('/api/events').set('Authorization', user);

      expect(res.status).toBe(200);
      expect(res.body.events.map((e) => e.code)).toEqual(['EV-A', 'EV-B']);
    });

    it('returns cursor-paged upcoming events', async () => {
      await createEvent({ code: 'EV-B', dateTime: '2030-05-01T10:00:00Z' });
      await createEvent({ code: 'EV-A', dateTime: '2030-03-01T10:00:00Z' });

      const first = await api().get('/api/events').query({ limit: 1 }).set('Authorization', user);
      const second = await api()
        .get('/api/events')
        .query({ limit: 1, cursor: first.body.nextCursor })
        .set('Authorization', user);

      expect(first.body).toMatchObject({ hasMore: true, events: [expect.objectContaining({ code: 'EV-A' })] });
      expect(second.body).toMatchObject({ hasMore: false, nextCursor: null, events: [expect.objectContaining({ code: 'EV-B' })] });
    });

    it('rejects pagination limits outside the supported range', async () => {
      const res = await api().get('/api/events').query({ limit: 0 }).set('Authorization', user);
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await createEvent({ code: 'EV-J', name: 'Jazz Night', category: 'concert', price: 300, dateTime: '2030-02-01T18:00:00Z' });
      await createEvent({ code: 'EV-T', name: 'Tech Talk', venue: 'KIIT Convention Centre', category: 'conference', price: 1200, dateTime: '2030-03-01T09:00:00Z' });
    });

    const search = (query) => api().get('/api/events/search').query(query).set('Authorization', user);

    it('searches by name', async () => {
      const res = await search({ q: 'jazz' });
      expect(res.body.events.map((e) => e.code)).toEqual(['EV-J']);
    });

    it('searches by venue and category', async () => {
      const res = await search({ venue: 'kiit', category: 'conference' });
      expect(res.body.events.map((e) => e.code)).toEqual(['EV-T']);
    });

    it('coerces price and date range query strings', async () => {
      const res = await search({ minPrice: '1000', from: '2030-02-15', to: '2030-03-31' });
      expect(res.status).toBe(200);
      expect(res.body.events.map((e) => e.code)).toEqual(['EV-T']);
    });

    it('rejects an inverted price range', async () => {
      const res = await search({ minPrice: '500', maxPrice: '100' });
      expect(res.status).toBe(400);
    });

    it('rejects an inverted date range', async () => {
      const res = await search({ from: '2030-05-01', to: '2030-01-01' });
      expect(res.status).toBe(400);
    });

    it('treats empty query params as "no filter"', async () => {
      const res = await search({ q: '', category: '' });
      expect(res.body.events).toHaveLength(2);
    });

    it('keeps search filters applied across cursor pages', async () => {
      await createEvent({ code: 'EV-J2', name: 'Jazz Afternoon', dateTime: '2030-04-01T10:00:00Z' });
      const first = await search({ q: 'jazz', limit: 1 });
      const second = await search({ q: 'jazz', limit: 1, cursor: first.body.nextCursor });

      expect(first.body).toMatchObject({ hasMore: true, events: [expect.objectContaining({ code: 'EV-J' })] });
      expect(second.body).toMatchObject({ hasMore: false, events: [expect.objectContaining({ code: 'EV-J2' })] });
    });

    it('rejects an invalid pagination cursor', async () => {
      const res = await search({ limit: 1, cursor: 'not-a-cursor' });
      expect(res.status).toBe(400);
      expect(res.body.error.message).toBe('Invalid pagination cursor');
    });
  });

  describe('GET /api/events/:id', () => {
    it('returns a single event', async () => {
      const { body } = await createEvent();
      const res = await api().get(`/api/events/${body.event.id}`).set('Authorization', user);
      expect(res.status).toBe(200);
      expect(res.body.event.code).toBe('JAZZ-24');
    });

    it('returns 404 for an unknown id', async () => {
      const res = await api().get('/api/events/unknown').set('Authorization', user);
      expect(res.status).toBe(404);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('updates the given fields', async () => {
      const { body } = await createEvent();

      const res = await api()
        .put(`/api/events/${body.event.id}`)
        .set('Authorization', admin)
        .send({ price: 400, venue: 'New Venue' });

      expect(res.status).toBe(200);
      expect(res.body.event).toMatchObject({ price: 400, venue: 'New Venue', name: 'Jazz by the Lake' });
    });

    it('rejects an empty update body', async () => {
      const { body } = await createEvent();
      const res = await api().put(`/api/events/${body.event.id}`).set('Authorization', admin).send({});
      expect(res.status).toBe(400);
    });

    it('rejects a code already used by another event (409)', async () => {
      await createEvent({ code: 'TAKEN' });
      const { body } = await createEvent({ code: 'MINE' });

      const res = await api().put(`/api/events/${body.event.id}`).set('Authorization', admin).send({ code: 'taken' });

      expect(res.status).toBe(409);
    });

    it('returns 404 for an unknown id', async () => {
      const res = await api().put('/api/events/unknown').set('Authorization', admin).send({ name: 'x' });
      expect(res.status).toBe(404);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('deletes the event (204)', async () => {
      const { body } = await createEvent();

      const res = await api().delete(`/api/events/${body.event.id}`).set('Authorization', admin);

      expect(res.status).toBe(204);
      const after = await api().get(`/api/events/${body.event.id}`).set('Authorization', admin);
      expect(after.status).toBe(404);
    });

    it('refuses to delete an event that has confirmed bookings (409)', async () => {
      const { body } = await createEvent();
      await api().post(`/api/events/${body.event.id}/book`).set('Authorization', user).send({ tickets: 1 });

      const res = await api().delete(`/api/events/${body.event.id}`).set('Authorization', admin);

      expect(res.status).toBe(409);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('adds seats to the event', async () => {
      const { body } = await createEvent({ seatsAvailable: 10 });

      const res = await api()
        .post(`/api/events/${body.event.id}/add-seats`)
        .set('Authorization', admin)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.event.seatsAvailable).toBe(60);
    });

    it.each([0, -5, 1.5, 'ten'])('rejects %p seats with 400', async (seats) => {
      const { body } = await createEvent();
      const res = await api().post(`/api/events/${body.event.id}/add-seats`).set('Authorization', admin).send({ seats });
      expect(res.status).toBe(400);
    });
  });
});
