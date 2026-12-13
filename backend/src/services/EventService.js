const { ConflictError, NotFoundError, BusinessRuleError } = require('../domain/errors');
const { hasStarted } = require('../domain/eventTiming');
const { decodeCursor, toPage } = require('../utils/cursor');

const normaliseCode = (code) => code.trim().toUpperCase();

/**
 * Event catalogue use cases: create, list, search, update, delete, add seats.
 */
class EventService {
  constructor({ eventRepository, bookingRepository, clock }) {
    this.eventRepository = eventRepository;
    this.bookingRepository = bookingRepository;
    this.clock = clock;
  }

  async createEvent(data) {
    const code = normaliseCode(data.code);
    this.#assertInFuture(data.dateTime);
    await this.#assertCodeAvailable(code);
    return this.eventRepository.create({ ...data, code });
  }

  /** All events that have not started yet, soonest first. */
  listUpcoming() {
    return this.eventRepository.search({ after: this.clock.now() });
  }

  async listUpcomingPage({ limit, cursor }) {
    const items = await this.eventRepository.searchPage(
      { after: this.clock.now() },
      { limit, cursor: decodeCursor(cursor) },
    );
    return toPage(items, limit, 'dateTime');
  }

  /**
   * @param {{ q?: string, venue?: string, category?: string, from?: Date, to?: Date,
   *           minPrice?: number, maxPrice?: number }} criteria
   */
  search(criteria) {
    return this.eventRepository.search({ ...criteria, after: this.clock.now() });
  }

  async searchPage({ limit, cursor, ...criteria }) {
    const items = await this.eventRepository.searchPage(
      { ...criteria, after: this.clock.now() },
      { limit, cursor: decodeCursor(cursor) },
    );
    return toPage(items, limit, 'dateTime');
  }

  async getEvent(id) {
    const event = await this.eventRepository.findById(id);
    if (!event) throw new NotFoundError('Event not found');
    return event;
  }

  async updateEvent(id, changes) {
    const existing = await this.getEvent(id);
    const patch = { ...changes };

    if (patch.code !== undefined) {
      patch.code = normaliseCode(patch.code);
      if (patch.code !== existing.code) await this.#assertCodeAvailable(patch.code);
    }
    if (patch.dateTime !== undefined) this.#assertInFuture(patch.dateTime);

    return this.eventRepository.update(id, patch);
  }

  async deleteEvent(id) {
    await this.getEvent(id);
    const activeBookings = await this.bookingRepository.countConfirmedByEvent(id);
    if (activeBookings > 0) {
      throw new ConflictError(
        `Cannot delete an event with ${activeBookings} active booking(s); cancel them first`,
      );
    }
    await this.eventRepository.delete(id);
  }

  async addSeats(id, seats) {
    const updated = await this.eventRepository.incrementSeats(id, seats);
    if (!updated) throw new NotFoundError('Event not found');
    return updated;
  }

  async #assertCodeAvailable(code) {
    if (await this.eventRepository.findByCode(code)) {
      throw new ConflictError(`Event code '${code}' already exists`);
    }
  }

  #assertInFuture(dateTime) {
    if (hasStarted(dateTime, this.clock.now())) {
      throw new BusinessRuleError('Event date and time must be in the future');
    }
  }
}

module.exports = EventService;
