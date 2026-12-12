const EventService = require('../../../src/services/EventService');
const InMemoryEventRepository = require('../../../src/repositories/memory/InMemoryEventRepository');
const {
  ConflictError,
  NotFoundError,
  BusinessRuleError,
} = require('../../../src/domain/errors');
const { createFixedClock } = require('../../helpers/testApp');
const { eventInput } = require('../../helpers/factories');

describe('EventService', () => {
  let service;
  let eventRepository;
  let bookingRepository;
  let clock;

  beforeEach(() => {
    clock = createFixedClock('2030-01-01T10:00:00.000Z');
    eventRepository = new InMemoryEventRepository();
    bookingRepository = { countConfirmedByEvent: jest.fn().mockResolvedValue(0) };
    service = new EventService({ eventRepository, bookingRepository, clock });
  });

  describe('createEvent', () => {
    it('stores the event and returns it with an id', async () => {
      const created = await service.createEvent(eventInput({ code: 'ROCK-1', name: 'Rock Night' }));

      expect(created.id).toBeDefined();
      expect(created).toMatchObject({ code: 'ROCK-1', name: 'Rock Night', seatsAvailable: 100 });
    });

    it('normalises the event code to trimmed upper case', async () => {
      const created = await service.createEvent(eventInput({ code: '  rock-1 ' }));

      expect(created.code).toBe('ROCK-1');
    });

    it('rejects a duplicate event code with a clear error', async () => {
      await service.createEvent(eventInput({ code: 'ROCK-1' }));

      await expect(service.createEvent(eventInput({ code: 'rock-1' }))).rejects.toThrow(
        new ConflictError("Event code 'ROCK-1' already exists"),
      );
    });

    it('rejects an event scheduled in the past', async () => {
      await expect(
        service.createEvent(eventInput({ dateTime: new Date('2029-12-31T10:00:00.000Z') })),
      ).rejects.toThrow(BusinessRuleError);
    });
  });

  describe('listUpcoming', () => {
    it('returns only future events, soonest first', async () => {
      await service.createEvent(eventInput({ code: 'LATER', dateTime: new Date('2030-06-01T10:00:00Z') }));
      await service.createEvent(eventInput({ code: 'SOON', dateTime: new Date('2030-02-01T10:00:00Z') }));
      await service.createEvent(eventInput({ code: 'TODAY', dateTime: new Date('2030-01-01T12:00:00Z') }));

      clock.set('2030-01-15T00:00:00Z'); // TODAY is now in the past

      const events = await service.listUpcoming();
      expect(events.map((e) => e.code)).toEqual(['SOON', 'LATER']);
    });
  });

  describe('search', () => {
    beforeEach(async () => {
      await service.createEvent(
        eventInput({ code: 'A', name: 'Jazz by the Lake', venue: 'Rabindra Mandap', category: 'concert', price: 300, dateTime: new Date('2030-02-10T18:00:00Z') }),
      );
      await service.createEvent(
        eventInput({ code: 'B', name: 'Tech Summit', venue: 'Convention Centre', category: 'conference', price: 1500, dateTime: new Date('2030-03-10T09:00:00Z') }),
      );
      await service.createEvent(
        eventInput({ code: 'C', name: 'Cricket Final', venue: 'Barabati Stadium', category: 'sports', price: 800, dateTime: new Date('2030-04-10T14:00:00Z') }),
      );
    });

    const codes = (events) => events.map((e) => e.code);

    it('matches part of the name, case-insensitively', async () => {
      expect(codes(await service.search({ q: 'jazz' }))).toEqual(['A']);
    });

    it('filters by venue', async () => {
      expect(codes(await service.search({ venue: 'stadium' }))).toEqual(['C']);
    });

    it('filters by category', async () => {
      expect(codes(await service.search({ category: 'conference' }))).toEqual(['B']);
    });

    it('filters by date range (inclusive)', async () => {
      const result = await service.search({
        from: new Date('2030-02-10T18:00:00Z'),
        to: new Date('2030-03-31T00:00:00Z'),
      });
      expect(codes(result)).toEqual(['A', 'B']);
    });

    it('filters by price range (inclusive)', async () => {
      expect(codes(await service.search({ minPrice: 300, maxPrice: 800 }))).toEqual(['A', 'C']);
    });

    it('combines filters', async () => {
      expect(codes(await service.search({ category: 'sports', maxPrice: 500 }))).toEqual([]);
    });

    it('never returns events that have already started', async () => {
      clock.set('2030-03-01T00:00:00Z');
      expect(codes(await service.search({}))).toEqual(['B', 'C']);
    });

    it('treats regex characters in text filters literally', async () => {
      expect(codes(await service.search({ q: '.*' }))).toEqual([]);
    });
  });

  describe('getEvent', () => {
    it('throws NotFoundError for an unknown id', async () => {
      await expect(service.getEvent('missing')).rejects.toThrow(NotFoundError);
    });
  });

  describe('updateEvent', () => {
    it('updates only the supplied fields', async () => {
      const event = await service.createEvent(eventInput({ name: 'Old name', price: 100 }));

      const updated = await service.updateEvent(event.id, { name: 'New name' });

      expect(updated).toMatchObject({ name: 'New name', price: 100, code: event.code });
    });

    it('allows keeping the same code', async () => {
      const event = await service.createEvent(eventInput({ code: 'SAME' }));

      await expect(service.updateEvent(event.id, { code: 'same' })).resolves.toMatchObject({ code: 'SAME' });
    });

    it('rejects changing the code to one used by another event', async () => {
      await service.createEvent(eventInput({ code: 'TAKEN' }));
      const event = await service.createEvent(eventInput({ code: 'MINE' }));

      await expect(service.updateEvent(event.id, { code: 'taken' })).rejects.toThrow(
        new ConflictError("Event code 'TAKEN' already exists"),
      );
    });

    it('rejects moving the event into the past', async () => {
      const event = await service.createEvent(eventInput());

      await expect(
        service.updateEvent(event.id, { dateTime: new Date('2029-01-01T00:00:00Z') }),
      ).rejects.toThrow(BusinessRuleError);
    });

    it('throws NotFoundError for an unknown id', async () => {
      await expect(service.updateEvent('missing', { name: 'x' })).rejects.toThrow(NotFoundError);
    });
  });

  describe('deleteEvent', () => {
    it('removes an event without active bookings', async () => {
      const event = await service.createEvent(eventInput());

      await service.deleteEvent(event.id);

      await expect(service.getEvent(event.id)).rejects.toThrow(NotFoundError);
    });

    it('refuses to delete an event that has confirmed bookings', async () => {
      const event = await service.createEvent(eventInput());
      bookingRepository.countConfirmedByEvent.mockResolvedValue(3);

      await expect(service.deleteEvent(event.id)).rejects.toThrow(ConflictError);
      await expect(service.getEvent(event.id)).resolves.toBeDefined();
    });

    it('throws NotFoundError for an unknown id', async () => {
      await expect(service.deleteEvent('missing')).rejects.toThrow(NotFoundError);
    });
  });

  describe('addSeats', () => {
    it('increases the seats available by the given amount', async () => {
      const event = await service.createEvent(eventInput({ seatsAvailable: 10 }));

      const updated = await service.addSeats(event.id, 50);

      expect(updated.seatsAvailable).toBe(60);
    });

    it('throws NotFoundError for an unknown id', async () => {
      await expect(service.addSeats('missing', 5)).rejects.toThrow(NotFoundError);
    });
  });
});
