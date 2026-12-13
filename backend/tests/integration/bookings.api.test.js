const request = require('supertest');
const { buildTestApp } = require('../helpers/testApp');
const { createUserWithToken } = require('../helpers/auth');
const { eventInput } = require('../helpers/factories');

describe('Bookings API', () => {
  let ctx;
  let alice;
  let bob;
  let event;

  beforeEach(async () => {
    ctx = buildTestApp(); // clock fixed at 2030-01-01T10:00Z
    ({ auth: alice } = await createUserWithToken(ctx));
    ({ auth: bob } = await createUserWithToken(ctx));
    event = await ctx.repositories.eventRepository.create(
      eventInput({ price: 500, seatsAvailable: 5, dateTime: new Date('2030-02-01T18:00:00Z') }),
    );
  });

  const api = () => request(ctx.app);
  const book = (auth, body, id = event.id) => api().post(`/api/events/${id}/book`).set('Authorization', auth).send(body);
  const seatsLeft = async () => (await ctx.repositories.eventRepository.findById(event.id)).seatsAvailable;

  describe('POST /api/events/:id/book', () => {
    it('books tickets and decreases seats (201)', async () => {
      const res = await book(alice, { tickets: 2 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({ tickets: 2, totalPrice: 1000, status: 'confirmed', cancellable: true });
      expect(await seatsLeft()).toBe(3);
    });

    it.each([
      ['zero', { tickets: 0 }],
      ['negative', { tickets: -2 }],
      ['fractional', { tickets: 1.5 }],
      ['a string', { tickets: 'two' }],
      ['missing', {}],
    ])('rejects %s tickets with 400 and leaves seats unchanged', async (_label, body) => {
      const res = await book(alice, body);

      expect(res.status).toBe(400);
      expect(res.body.error.message).toBeDefined();
      expect(await seatsLeft()).toBe(5);
    });

    it('rejects more tickets than available with 422', async () => {
      const res = await book(alice, { tickets: 6 });

      expect(res.status).toBe(422);
      expect(res.body.error.message).toBe('Only 5 seat(s) available for this event');
      expect(await seatsLeft()).toBe(5);
    });

    it('rejects a past event with 422', async () => {
      ctx.clock.set('2030-03-01T00:00:00Z');
      const res = await book(alice, { tickets: 1 });
      expect(res.status).toBe(422);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await book(alice, { tickets: 1 }, 'unknown');
      expect(res.status).toBe(404);
    });

    it('requires authentication', async () => {
      const res = await api().post(`/api/events/${event.id}/book`).send({ tickets: 1 });
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/bookings/me', () => {
    it("returns only the caller's bookings", async () => {
      await book(alice, { tickets: 1 });
      await book(bob, { tickets: 2 });

      const res = await api().get('/api/bookings/me').set('Authorization', alice);

      expect(res.status).toBe(200);
      expect(res.body.bookings).toHaveLength(1);
      expect(res.body.bookings[0]).toMatchObject({ tickets: 1, event: expect.objectContaining({ code: event.code }) });
    });

    it("returns only the caller's bookings across cursor pages", async () => {
      await book(alice, { tickets: 1 });
      await book(alice, { tickets: 1 });
      await book(bob, { tickets: 1 });

      const first = await api().get('/api/bookings/me').query({ limit: 1 }).set('Authorization', alice);
      const second = await api()
        .get('/api/bookings/me')
        .query({ limit: 1, cursor: first.body.nextCursor })
        .set('Authorization', alice);

      expect(first.body).toMatchObject({ hasMore: true, bookings: [expect.objectContaining({ userId: expect.any(String) })] });
      expect(second.body).toMatchObject({ hasMore: false, nextCursor: null, bookings: [expect.objectContaining({ userId: expect.any(String) })] });
      expect(second.body.bookings[0].id).not.toBe(first.body.bookings[0].id);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    let bookingId;

    beforeEach(async () => {
      const res = await book(alice, { tickets: 3 });
      bookingId = res.body.booking.id;
    });

    const cancel = (auth, id = bookingId) => api().post(`/api/bookings/${id}/cancel`).set('Authorization', auth);

    it('cancels the booking and returns seats', async () => {
      const res = await cancel(alice);

      expect(res.status).toBe(200);
      expect(res.body.booking.status).toBe('cancelled');
      expect(await seatsLeft()).toBe(5);
    });

    it("returns 403 when cancelling someone else's booking", async () => {
      const res = await cancel(bob);
      expect(res.status).toBe(403);
      expect(await seatsLeft()).toBe(2);
    });

    it('returns 409 when cancelling twice', async () => {
      await cancel(alice);
      const res = await cancel(alice);

      expect(res.status).toBe(409);
      expect(await seatsLeft()).toBe(5);
    });

    it('returns 422 after the event has started', async () => {
      ctx.clock.set('2030-02-01T18:30:00Z');
      const res = await cancel(alice);
      expect(res.status).toBe(422);
    });

    it('returns 404 for an unknown booking', async () => {
      const res = await cancel(alice, 'unknown');
      expect(res.status).toBe(404);
    });
  });
});
