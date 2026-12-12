const BookingService = require('../../../src/services/BookingService');
const InMemoryEventRepository = require('../../../src/repositories/memory/InMemoryEventRepository');
const InMemoryBookingRepository = require('../../../src/repositories/memory/InMemoryBookingRepository');
const {
  ValidationError,
  NotFoundError,
  ForbiddenError,
  ConflictError,
  BusinessRuleError,
} = require('../../../src/domain/errors');
const { createFixedClock } = require('../../helpers/testApp');
const { eventInput } = require('../../helpers/factories');

describe('BookingService', () => {
  let service;
  let eventRepository;
  let bookingRepository;
  let clock;
  let event;

  const USER = 'user-1';
  const OTHER_USER = 'user-2';

  beforeEach(async () => {
    clock = createFixedClock('2030-01-01T10:00:00.000Z');
    eventRepository = new InMemoryEventRepository();
    bookingRepository = new InMemoryBookingRepository();
    service = new BookingService({ eventRepository, bookingRepository, clock });
    event = await eventRepository.create(
      eventInput({ code: 'GIG', price: 249.99, seatsAvailable: 10, dateTime: new Date('2030-02-01T18:00:00Z') }),
    );
  });

  const seatsLeft = async () => (await eventRepository.findById(event.id)).seatsAvailable;

  describe('bookTickets', () => {
    it('reduces seats available by the number of tickets', async () => {
      await service.bookTickets({ userId: USER, eventId: event.id, tickets: 3 });

      expect(await seatsLeft()).toBe(7);
    });

    it('stores a confirmed booking with user, event, tickets, total price and time', async () => {
      const booking = await service.bookTickets({ userId: USER, eventId: event.id, tickets: 3 });

      expect(booking).toMatchObject({
        userId: USER,
        eventId: event.id,
        tickets: 3,
        unitPrice: 249.99,
        totalPrice: 749.97,
        status: 'confirmed',
        bookedAt: new Date('2030-01-01T10:00:00.000Z'),
      });
      expect(booking.event).toMatchObject({ code: 'GIG', name: event.name, venue: event.venue });
    });

    it('keeps the price paid even if the ticket price changes later', async () => {
      const booking = await service.bookTickets({ userId: USER, eventId: event.id, tickets: 2 });
      await eventRepository.update(event.id, { price: 999 });

      const [stored] = await service.listForUser(USER);
      expect(stored.totalPrice).toBe(499.98);
      expect(stored.id).toBe(booking.id);
    });

    it('allows booking exactly the remaining seats', async () => {
      await service.bookTickets({ userId: USER, eventId: event.id, tickets: 10 });

      expect(await seatsLeft()).toBe(0);
    });

    it.each([0, -1, 1.5, Number.NaN])(
      'rejects %p tickets and leaves seats unchanged',
      async (tickets) => {
        await expect(service.bookTickets({ userId: USER, eventId: event.id, tickets })).rejects.toThrow(
          ValidationError,
        );
        expect(await seatsLeft()).toBe(10);
      },
    );

    it('rejects more tickets than seats available and leaves seats unchanged', async () => {
      await expect(service.bookTickets({ userId: USER, eventId: event.id, tickets: 11 })).rejects.toThrow(
        new BusinessRuleError('Only 10 seat(s) available for this event'),
      );
      expect(await seatsLeft()).toBe(10);
    });

    it('rejects booking a sold-out event', async () => {
      await service.bookTickets({ userId: USER, eventId: event.id, tickets: 10 });

      await expect(service.bookTickets({ userId: OTHER_USER, eventId: event.id, tickets: 1 })).rejects.toThrow(
        /sold out/i,
      );
    });

    it('rejects booking an event that has already started', async () => {
      clock.set('2030-02-01T18:00:00Z');

      await expect(service.bookTickets({ userId: USER, eventId: event.id, tickets: 1 })).rejects.toThrow(
        new BusinessRuleError('This event has already started and can no longer be booked'),
      );
      expect(await seatsLeft()).toBe(10);
    });

    it('throws NotFoundError for an unknown event', async () => {
      await expect(service.bookTickets({ userId: USER, eventId: 'nope', tickets: 1 })).rejects.toThrow(
        NotFoundError,
      );
    });

    it('fails safely when seats run out between the check and the update (race)', async () => {
      jest.spyOn(eventRepository, 'decrementSeatsIfAvailable').mockResolvedValueOnce(null);

      await expect(service.bookTickets({ userId: USER, eventId: event.id, tickets: 2 })).rejects.toThrow(
        BusinessRuleError,
      );
      expect(await bookingRepository.findByUser(USER)).toHaveLength(0);
    });

    it('returns the seats if storing the booking fails', async () => {
      jest.spyOn(bookingRepository, 'create').mockRejectedValueOnce(new Error('db down'));

      await expect(service.bookTickets({ userId: USER, eventId: event.id, tickets: 4 })).rejects.toThrow('db down');
      expect(await seatsLeft()).toBe(10);
    });
  });

  describe('listForUser', () => {
    it("returns only the user's bookings, newest first, with cancellability", async () => {
      await service.bookTickets({ userId: USER, eventId: event.id, tickets: 1 });
      clock.set('2030-01-02T10:00:00Z');
      const second = await service.bookTickets({ userId: USER, eventId: event.id, tickets: 2 });
      await service.bookTickets({ userId: OTHER_USER, eventId: event.id, tickets: 1 });

      const bookings = await service.listForUser(USER);

      expect(bookings).toHaveLength(2);
      expect(bookings[0].id).toBe(second.id);
      expect(bookings.every((b) => b.cancellable)).toBe(true);
    });

    it('marks bookings as not cancellable once the event has started', async () => {
      await service.bookTickets({ userId: USER, eventId: event.id, tickets: 1 });
      clock.set('2030-02-02T00:00:00Z');

      const [booking] = await service.listForUser(USER);
      expect(booking.cancellable).toBe(false);
    });
  });

  describe('cancelBooking', () => {
    let booking;

    beforeEach(async () => {
      booking = await service.bookTickets({ userId: USER, eventId: event.id, tickets: 4 });
    });

    it('marks the booking cancelled and returns its tickets to the event', async () => {
      const cancelled = await service.cancelBooking({ userId: USER, bookingId: booking.id });

      expect(cancelled.status).toBe('cancelled');
      expect(cancelled.cancelledAt).toEqual(clock.now());
      expect(cancelled.cancellable).toBe(false);
      expect(await seatsLeft()).toBe(10);
    });

    it('forbids cancelling somebody else’s booking', async () => {
      await expect(service.cancelBooking({ userId: OTHER_USER, bookingId: booking.id })).rejects.toThrow(
        ForbiddenError,
      );
      expect(await seatsLeft()).toBe(6);
    });

    it('rejects cancelling the same booking twice', async () => {
      await service.cancelBooking({ userId: USER, bookingId: booking.id });

      await expect(service.cancelBooking({ userId: USER, bookingId: booking.id })).rejects.toThrow(
        new ConflictError('Booking is already cancelled'),
      );
      expect(await seatsLeft()).toBe(10);
    });

    it('rejects cancelling after the event has started', async () => {
      clock.set('2030-02-01T18:00:00Z');

      await expect(service.cancelBooking({ userId: USER, bookingId: booking.id })).rejects.toThrow(
        BusinessRuleError,
      );
      expect(await seatsLeft()).toBe(6);
    });

    it('uses the current event time if the admin rescheduled the event', async () => {
      await eventRepository.update(event.id, { dateTime: new Date('2030-01-01T11:00:00Z') });
      clock.set('2030-01-01T12:00:00Z');

      await expect(service.cancelBooking({ userId: USER, bookingId: booking.id })).rejects.toThrow(
        BusinessRuleError,
      );
    });

    it('does not return seats twice if a concurrent cancel wins the race', async () => {
      jest.spyOn(bookingRepository, 'markCancelled').mockResolvedValueOnce(null);

      await expect(service.cancelBooking({ userId: USER, bookingId: booking.id })).rejects.toThrow(ConflictError);
      expect(await seatsLeft()).toBe(6);
    });

    it('throws NotFoundError for an unknown booking', async () => {
      await expect(service.cancelBooking({ userId: USER, bookingId: 'nope' })).rejects.toThrow(NotFoundError);
    });
  });
});
