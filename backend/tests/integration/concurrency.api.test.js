const request = require('supertest');
const { buildTestApp } = require('../helpers/testApp');
const { createUserWithToken } = require('../helpers/auth');
const { eventInput } = require('../helpers/factories');

jest.setTimeout(30_000);

describe('Booking concurrency API', () => {
  let ctx;
  let users;
  let event;

  const prepare = async (seats) => {
    ctx = buildTestApp();
    users = await Promise.all(
      Array.from({ length: 200 }, (_, index) =>
        createUserWithToken(ctx, { email: `buyer-${index}@concurrency.test` }),
      ),
    );
    event = await ctx.repositories.eventRepository.create(eventInput({ seatsAvailable: seats }));
  };

  const sendBookings = (ticketCounts) =>
    Promise.all(
      users.map(({ auth }, index) =>
        request(ctx.app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', auth)
          .send({ tickets: ticketCounts[index] }),
      ),
    );

  it('sells exactly 50 seats to 200 simultaneous one-ticket requests', async () => {
    await prepare(50);

    const responses = await sendBookings(Array(200).fill(1));
    const accepted = responses.filter((response) => response.status === 201);
    const rejected = responses.filter((response) => response.status === 422);

    expect(accepted).toHaveLength(50);
    expect(rejected).toHaveLength(150);
    expect(responses.every((response) => [201, 422].includes(response.status))).toBe(true);
    expect(await ctx.repositories.bookingRepository.countConfirmedByEvent(event.id)).toBe(50);
    expect((await ctx.repositories.eventRepository.findById(event.id)).seatsAvailable).toBe(0);
  });

  it('never oversells when simultaneous requests ask for mixed ticket counts', async () => {
    await prepare(50);

    const ticketCounts = Array.from({ length: 200 }, (_, index) => (index % 3) + 1);
    const responses = await sendBookings(ticketCounts);
    const accepted = responses.filter((response) => response.status === 201);
    const rejected = responses.filter((response) => response.status === 422);
    const bookedTickets = accepted.reduce((total, response) => total + response.body.booking.tickets, 0);
    const remainingSeats = (await ctx.repositories.eventRepository.findById(event.id)).seatsAvailable;

    expect(accepted.length + rejected.length).toBe(200);
    expect(responses.every((response) => [201, 422].includes(response.status))).toBe(true);
    expect(bookedTickets).toBeLessThanOrEqual(50);
    expect(remainingSeats).toBe(50 - bookedTickets);
    expect(remainingSeats).toBeGreaterThanOrEqual(0);
    expect(await ctx.repositories.bookingRepository.countConfirmedByEvent(event.id)).toBe(accepted.length);
  });

  it('returns tickets only once when 20 simultaneous requests cancel one booking', async () => {
    await prepare(5);
    const bookingResponse = await request(ctx.app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', users[0].auth)
      .send({ tickets: 3 });
    const bookingId = bookingResponse.body.booking.id;

    const responses = await Promise.all(
      Array.from({ length: 20 }, () =>
        request(ctx.app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', users[0].auth),
      ),
    );
    const successful = responses.filter((response) => response.status === 200);
    const rejected = responses.filter((response) => response.status === 409);

    expect(successful).toHaveLength(1);
    expect(rejected).toHaveLength(19);
    expect(await ctx.repositories.eventRepository.findById(event.id)).toMatchObject({ seatsAvailable: 5 });
    expect(await ctx.repositories.bookingRepository.findById(bookingId)).toMatchObject({ status: 'cancelled' });
  });
});
