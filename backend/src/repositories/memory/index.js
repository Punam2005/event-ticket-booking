const InMemoryUserRepository = require('./InMemoryUserRepository');

/** Creates a fresh, isolated set of in-memory repositories. */
const createInMemoryRepositories = () => ({
  userRepository: new InMemoryUserRepository(),
});

module.exports = { createInMemoryRepositories };
