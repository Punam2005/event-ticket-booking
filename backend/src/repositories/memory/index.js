const InMemoryUserRepository = require('./InMemoryUserRepository');
const InMemoryEventRepository = require('./InMemoryEventRepository');
const InMemoryBookingRepository = require('./InMemoryBookingRepository');

/** Creates a fresh, isolated set of in-memory repositories (used by tests). */
const createInMemoryRepositories = () => ({
  userRepository: new InMemoryUserRepository(),
  eventRepository: new InMemoryEventRepository(),
  bookingRepository: new InMemoryBookingRepository(),
});

module.exports = { createInMemoryRepositories };
