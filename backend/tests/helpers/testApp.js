const { createApp } = require('../../src/app');
const { buildContainer } = require('../../src/container');
const { createInMemoryRepositories } = require('../../src/repositories/memory');

/** A clock the tests can move, so "now" is deterministic. */
const createFixedClock = (iso = '2030-01-01T10:00:00.000Z') => {
  let current = new Date(iso);
  return {
    now: () => new Date(current),
    set: (next) => {
      current = new Date(next);
    },
  };
};

/**
 * Builds a fully wired Express app backed by in-memory repositories.
 * Returns the app plus handles tests need for arranging state.
 */
const buildTestApp = () => {
  const clock = createFixedClock();
  const repositories = createInMemoryRepositories();
  const container = buildContainer({
    repositories,
    clock,
    config: { jwtSecret: 'api-test-secret', jwtExpiresIn: '1h', bcryptRounds: 4 },
  });
  return { app: createApp(container), container, repositories, clock };
};

module.exports = { buildTestApp, createFixedClock };
