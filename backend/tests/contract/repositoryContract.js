const { ConflictError } = require('../../src/domain/errors');
const { eventInput } = require('../helpers/factories');

/**
 * Behaviour every repository implementation must satisfy (Liskov):
 * services can use the in-memory and MongoDB versions interchangeably.
 *
 * @param {string} label
 * @param {object} hooks
 * @param {() => Promise<object>} hooks.createRepositories fresh, empty repositories
 * @param {() => string} hooks.makeId a valid id that does not exist yet
 * @param {() => Promise<void>} [hooks.beforeAll]
 * @param {() => Promise<void>} [hooks.afterAll]
 */
const runRepositoryContract = (label, hooks) => {
  describe(`${label} repositories`, () => {
    let repos;

    if (hooks.beforeAll) beforeAll(hooks.beforeAll);
    if (hooks.afterAll) afterAll(hooks.afterAll);

    beforeEach(async () => {
      repos = await hooks.createRepositories();
    });

    describe('UserRepository', () => {
      const userData = { name: 'Meera', email: 'meera@example.com', passwordHash: 'hash', role: 'user' };

      it('creates and finds users by id and email', async () => {
        const created = await repos.userRepository.create(userData);

        expect(created).toMatchObject({ ...userData, id: expect.any(String) });
        expect(await repos.userRepository.findById(created.id)).toMatchObject(userData);
        expect(await repos.userRepository.findByEmail('meera@example.com')).toMatchObject({ id: created.id });
      });

      it('returns null for unknown or malformed ids', async () => {
        expect(await repos.userRepository.findById(hooks.makeId())).toBeNull();
        expect(await repos.userRepository.findById('not-an-id')).toBeNull();
        expect(await repos.userRepository.findByEmail('ghost@example.com')).toBeNull();
      });

      it('enforces unique emails at the storage level', async () => {
        await repos.userRepository.create(userData);
        await expect(repos.userRepository.create(userData)).rejects.toThrow(ConflictError);
      });
    });

    describe('EventRepository', () => {
      it('creates events with a string id and Date dateTime', async () => {
        const created = await repos.eventRepository.create(eventInput({ code: 'C-1' }));

        expect(created.id).toEqual(expect.any(String));
        expect(created.dateTime).toBeInstanceOf(Date);
        expect(await repos.eventRepository.findByCode('C-1')).toMatchObject({ id: created.id });
      });

      it('enforces unique codes at the storage level', async () => {
        await repos.eventRepository.create(eventInput({ code: 'DUP' }));
        await expect(repos.eventRepository.create(eventInput({ code: 'DUP' }))).rejects.toThrow(ConflictError);
      });

      it('updates, and returns null when updating an unknown id', async () => {
        const created = await repos.eventRepository.create(eventInput());

        expect(await repos.eventRepository.update(created.id, { price: 42 })).toMatchObject({ price: 42 });
        expect(await repos.eventRepository.update(hooks.makeId(), { price: 1 })).toBeNull();
        expect(await repos.eventRepository.update('not-an-id', { price: 1 })).toBeNull();
      });

      it('deletes and reports whether something was deleted', async () => {
        const created = await repos.eventRepository.create(eventInput());

        expect(await repos.eventRepository.delete(created.id)).toBe(true);
        expect(await repos.eventRepository.delete(created.id)).toBe(false);
        expect(await repos.eventRepository.findById(created.id)).toBeNull();
      });

      it('searches with every criterion, sorted by date', async () => {
        await repos.eventRepository.create(
          eventInput({ code: 'S-1', name: 'Rock (Live)', venue: 'Hall A', category: 'concert', price: 100, dateTime: new Date('2030-01-10T00:00:00Z') }),
        );
        await repos.eventRepository.create(
          eventInput({ code: 'S-2', name: 'Dev Conf', venue: 'Hall B', category: 'conference', price: 900, dateTime: new Date('2030-01-05T00:00:00Z') }),
        );
        const codes = async (criteria) => (await repos.eventRepository.search(criteria)).map((e) => e.code);

        expect(await codes({})).toEqual(['S-2', 'S-1']);
        expect(await codes({ q: 'rock (live' })).toEqual(['S-1']);
        expect(await codes({ venue: 'hall b' })).toEqual(['S-2']);
        expect(await codes({ category: 'concert' })).toEqual(['S-1']);
        expect(await codes({ minPrice: 100, maxPrice: 100 })).toEqual(['S-1']);
        expect(await codes({ after: new Date('2030-01-05T00:00:00Z') })).toEqual(['S-1']);
        expect(await codes({ from: new Date('2030-01-05T00:00:00Z'), to: new Date('2030-01-06T00:00:00Z') })).toEqual(['S-2']);
        expect(await codes({ q: undefined, category: undefined })).toEqual(['S-2', 'S-1']);
      });

      it('never oversells when seats are decremented concurrently', async () => {
        const created = await repos.eventRepository.create(eventInput({ seatsAvailable: 10 }));

        const results = await Promise.all(
          Array.from({ length: 5 }, () => repos.eventRepository.decrementSeatsIfAvailable(created.id, 3)),
        );

        expect(results.filter(Boolean)).toHaveLength(3);
        expect((await repos.eventRepository.findById(created.id)).seatsAvailable).toBe(1);
      });

      it('increments seats and returns null for unknown events', async () => {
        const created = await repos.eventRepository.create(eventInput({ seatsAvailable: 1 }));

        expect((await repos.eventRepository.incrementSeats(created.id, 4)).seatsAvailable).toBe(5);
        expect(await repos.eventRepository.incrementSeats(hooks.makeId(), 4)).toBeNull();
        expect(await repos.eventRepository.decrementSeatsIfAvailable(hooks.makeId(), 1)).toBeNull();
      });
    });

    describe('BookingRepository', () => {
      const bookingData = (overrides = {}) => ({
        userId: overrides.userId ?? hooks.makeId(),
        eventId: overrides.eventId ?? hooks.makeId(),
        tickets: 2,
        unitPrice: 100,
        totalPrice: 200,
        status: 'confirmed',
        bookedAt: new Date('2030-01-01T00:00:00Z'),
        event: { code: 'E', name: 'Event', venue: 'V', category: 'concert', dateTime: new Date('2030-02-01T00:00:00Z') },
        ...overrides,
      });

      it('creates bookings and finds them by id', async () => {
        const created = await repos.bookingRepository.create(bookingData());

        expect(created.id).toEqual(expect.any(String));
        expect(await repos.bookingRepository.findById(created.id)).toMatchObject({
          tickets: 2,
          status: 'confirmed',
          userId: created.userId,
          eventId: created.eventId,
        });
        expect(await repos.bookingRepository.findById('not-an-id')).toBeNull();
      });

      it("lists a user's bookings newest first", async () => {
        const userId = hooks.makeId();
        await repos.bookingRepository.create(bookingData({ userId, bookedAt: new Date('2030-01-01T00:00:00Z') }));
        const newer = await repos.bookingRepository.create(bookingData({ userId, bookedAt: new Date('2030-01-02T00:00:00Z') }));
        await repos.bookingRepository.create(bookingData());

        const mine = await repos.bookingRepository.findByUser(userId);
        expect(mine.map((b) => b.id)).toEqual([newer.id, expect.any(String)]);
        expect(mine[0].event.dateTime).toBeInstanceOf(Date);
      });

      it('cancels a confirmed booking exactly once, even concurrently', async () => {
        const created = await repos.bookingRepository.create(bookingData());
        const at = new Date('2030-01-03T00:00:00Z');

        const results = await Promise.all([
          repos.bookingRepository.markCancelled(created.id, at),
          repos.bookingRepository.markCancelled(created.id, at),
        ]);

        expect(results.filter(Boolean)).toHaveLength(1);
        expect(results.find(Boolean)).toMatchObject({ status: 'cancelled', cancelledAt: at });
        expect(await repos.bookingRepository.markCancelled('not-an-id', at)).toBeNull();
      });

      it('counts confirmed bookings for an event', async () => {
        const eventId = hooks.makeId();
        await repos.bookingRepository.create(bookingData({ eventId }));
        await repos.bookingRepository.create(bookingData({ eventId, status: 'cancelled' }));
        await repos.bookingRepository.create(bookingData());

        expect(await repos.bookingRepository.countConfirmedByEvent(eventId)).toBe(1);
        expect(await repos.bookingRepository.countConfirmedByEvent('not-an-id')).toBe(0);
      });
    });
  });
};

module.exports = { runRepositoryContract };
