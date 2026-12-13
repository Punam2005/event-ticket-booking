const {
  ValidationError,
  NotFoundError,
  ForbiddenError,
  ConflictError,
  BusinessRuleError,
} = require('../domain/errors');
const { BOOKING_STATUS } = require('../domain/constants');
const { hasStarted } = require('../domain/eventTiming');
const { decodeCursor, toPage } = require('../utils/cursor');

/** Multiplies in whole paise/cents so 249.99 * 3 is exactly 749.97. */
const calculateTotal = (unitPrice, tickets) => Math.round(unitPrice * 100) * tickets / 100;

const isValidTicketCount = (tickets) => Number.isInteger(tickets) && tickets >= 1;

/**
 * Booking use cases: book tickets, list my bookings, cancel a booking.
 *
 * Seat changes go through atomic repository operations
 * (`decrementSeatsIfAvailable`, `markCancelled`) so concurrent requests can
 * never oversell an event or refund the same booking twice.
 */
class BookingService {
  constructor({ eventRepository, bookingRepository, clock }) {
    this.eventRepository = eventRepository;
    this.bookingRepository = bookingRepository;
    this.clock = clock;
  }

  async bookTickets({ userId, eventId, tickets }) {
    if (!isValidTicketCount(tickets)) {
      throw new ValidationError('Number of tickets must be a whole number of at least 1');
    }

    const event = await this.eventRepository.findById(eventId);
    if (!event) throw new NotFoundError('Event not found');
    this.#assertNotStarted(event.dateTime, 'This event has already started and can no longer be booked');
    this.#assertEnoughSeats(event.seatsAvailable, tickets);

    // Atomic "decrement only if enough seats" guards against a parallel booking.
    const reserved = await this.eventRepository.decrementSeatsIfAvailable(eventId, tickets);
    if (!reserved) throw new BusinessRuleError('Not enough seats available; please try again');

    try {
      const booking = await this.bookingRepository.create({
        userId,
        eventId,
        tickets,
        unitPrice: event.price,
        totalPrice: calculateTotal(event.price, tickets),
        status: BOOKING_STATUS.CONFIRMED,
        bookedAt: this.clock.now(),
        event: {
          code: event.code,
          name: event.name,
          venue: event.venue,
          category: event.category,
          dateTime: event.dateTime,
        },
      });
      return this.#withCancellable(booking, event.dateTime);
    } catch (error) {
      // Compensate: release the seats we reserved, then surface the failure.
      await this.eventRepository.incrementSeats(eventId, tickets);
      throw error;
    }
  }

  async listForUser(userId) {
    const bookings = await this.bookingRepository.findByUser(userId);
    return bookings.map((booking) => this.#withCancellable(booking, booking.event.dateTime));
  }

  async listForUserPage(userId, { limit, cursor }) {
    const bookings = await this.bookingRepository.findByUserPage(userId, {
      limit,
      cursor: decodeCursor(cursor),
    });
    const page = toPage(bookings, limit, 'bookedAt');
    return {
      ...page,
      items: page.items.map((booking) => this.#withCancellable(booking, booking.event.dateTime)),
    };
  }

  async cancelBooking({ userId, bookingId }) {
    const booking = await this.bookingRepository.findById(bookingId);
    if (!booking) throw new NotFoundError('Booking not found');
    if (booking.userId !== userId) throw new ForbiddenError('You can only cancel your own bookings');
    if (booking.status === BOOKING_STATUS.CANCELLED) throw new ConflictError('Booking is already cancelled');

    // Prefer the live event time in case an admin rescheduled it.
    const event = await this.eventRepository.findById(booking.eventId);
    const startsAt = event ? event.dateTime : booking.event.dateTime;
    this.#assertNotStarted(startsAt, 'Bookings cannot be cancelled after the event has started');

    const cancelled = await this.bookingRepository.markCancelled(bookingId, this.clock.now());
    if (!cancelled) throw new ConflictError('Booking is already cancelled');

    await this.eventRepository.incrementSeats(booking.eventId, booking.tickets);
    return this.#withCancellable(cancelled, startsAt);
  }

  #assertNotStarted(startsAt, message) {
    if (hasStarted(startsAt, this.clock.now())) throw new BusinessRuleError(message);
  }

  #assertEnoughSeats(seatsAvailable, tickets) {
    if (seatsAvailable === 0) throw new BusinessRuleError('This event is sold out');
    if (tickets > seatsAvailable) {
      throw new BusinessRuleError(`Only ${seatsAvailable} seat(s) available for this event`);
    }
  }

  #withCancellable(booking, eventStartsAt) {
    const cancellable =
      booking.status === BOOKING_STATUS.CONFIRMED && !hasStarted(eventStartsAt, this.clock.now());
    return { ...booking, cancellable };
  }
}

module.exports = BookingService;
module.exports.calculateTotal = calculateTotal;
