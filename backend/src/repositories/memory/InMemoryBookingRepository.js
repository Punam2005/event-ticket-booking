const { randomUUID } = require('node:crypto');
const { BOOKING_STATUS } = require('../../domain/constants');

/** Copies so callers can never mutate stored state (Dates are treated as immutable). */
const clone = (booking) => ({ ...booking, event: { ...booking.event } });

/**
 * In-memory implementation of the BookingRepository contract.
 *
 * Contract:
 *   create(data) -> Booking
 *   findById(id) -> Booking | null
 *   findByUser(userId) -> Booking[] newest first
 *   markCancelled(id, cancelledAt) -> Booking | null (null unless it was confirmed)
 *   countConfirmedByEvent(eventId) -> number
 */
class InMemoryBookingRepository {
  constructor() {
    this.bookings = new Map();
  }

  async create(data) {
    const booking = { ...data, id: randomUUID() };
    this.bookings.set(booking.id, booking);
    return clone(booking);
  }

  async findById(id) {
    const booking = this.bookings.get(id);
    return booking ? clone(booking) : null;
  }

  async findByUser(userId) {
    return [...this.bookings.values()]
      .filter((b) => b.userId === userId)
      .sort((a, b) => b.bookedAt - a.bookedAt)
      .map(clone);
  }

  async findByUserPage(userId, { limit, cursor }) {
    return [...this.bookings.values()]
      .filter((booking) => {
        if (booking.userId !== userId) return false;
        if (!cursor) return true;
        const timeDifference = booking.bookedAt - cursor.date;
        return timeDifference < 0 || (timeDifference === 0 && booking.id < cursor.id);
      })
      .sort((a, b) => b.bookedAt - a.bookedAt || b.id.localeCompare(a.id))
      .slice(0, limit + 1)
      .map(clone);
  }

  async markCancelled(id, cancelledAt) {
    const booking = this.bookings.get(id);
    if (!booking || booking.status !== BOOKING_STATUS.CONFIRMED) return null;
    booking.status = BOOKING_STATUS.CANCELLED;
    booking.cancelledAt = cancelledAt;
    return clone(booking);
  }

  async countConfirmedByEvent(eventId) {
    return [...this.bookings.values()].filter(
      (b) => b.eventId === eventId && b.status === BOOKING_STATUS.CONFIRMED,
    ).length;
  }
}

module.exports = InMemoryBookingRepository;
