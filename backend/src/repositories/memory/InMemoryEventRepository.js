const { randomUUID } = require('node:crypto');
const { ConflictError } = require('../../domain/errors');

const includesIgnoreCase = (value, term) => value.toLowerCase().includes(term.toLowerCase());

/** Predicates for each supported search criterion; undefined criteria are skipped. */
const matchers = {
  after: (e, v) => e.dateTime > v,
  from: (e, v) => e.dateTime >= v,
  to: (e, v) => e.dateTime <= v,
  q: (e, v) => includesIgnoreCase(e.name, v),
  venue: (e, v) => includesIgnoreCase(e.venue, v),
  category: (e, v) => e.category === v,
  minPrice: (e, v) => e.price >= v,
  maxPrice: (e, v) => e.price <= v,
};

const clone = (event) => ({ ...event, dateTime: new Date(event.dateTime) });

/**
 * In-memory implementation of the EventRepository contract.
 *
 * Contract:
 *   create(data) -> Event
 *   findById(id) / findByCode(code) -> Event | null
 *   update(id, changes) -> Event | null
 *   delete(id) -> boolean
 *   search(criteria) -> Event[] sorted by dateTime ascending
 *   decrementSeatsIfAvailable(id, n) -> Event | null (null when not enough seats)
 *   incrementSeats(id, n) -> Event | null
 */
class InMemoryEventRepository {
  constructor() {
    this.events = new Map();
  }

  async create(data) {
    if (await this.findByCode(data.code)) throw new ConflictError(`Event code '${data.code}' already exists`);
    const event = { ...data, id: randomUUID(), createdAt: new Date() };
    this.events.set(event.id, event);
    return clone(event);
  }

  async findById(id) {
    const event = this.events.get(id);
    return event ? clone(event) : null;
  }

  async findByCode(code) {
    const event = [...this.events.values()].find((e) => e.code === code);
    return event ? clone(event) : null;
  }

  async update(id, changes) {
    const event = this.events.get(id);
    if (!event) return null;
    Object.assign(event, changes);
    return clone(event);
  }

  async delete(id) {
    return this.events.delete(id);
  }

  async search(criteria = {}) {
    const active = Object.entries(criteria).filter(([key, value]) => value !== undefined && matchers[key]);
    return [...this.events.values()]
      .filter((event) => active.every(([key, value]) => matchers[key](event, value)))
      .sort((a, b) => a.dateTime - b.dateTime)
      .map(clone);
  }

  async searchPage(criteria, { limit, cursor }) {
    const events = await this.search(criteria);
    return events
      .filter((event) => {
        if (!cursor) return true;
        const timeDifference = event.dateTime - cursor.date;
        return timeDifference > 0 || (timeDifference === 0 && event.id > cursor.id);
      })
      .sort((a, b) => a.dateTime - b.dateTime || a.id.localeCompare(b.id))
      .slice(0, limit + 1);
  }

  async decrementSeatsIfAvailable(id, count) {
    const event = this.events.get(id);
    if (!event || event.seatsAvailable < count) return null;
    event.seatsAvailable -= count;
    return clone(event);
  }

  async incrementSeats(id, count) {
    const event = this.events.get(id);
    if (!event) return null;
    event.seatsAvailable += count;
    return clone(event);
  }
}

module.exports = InMemoryEventRepository;
