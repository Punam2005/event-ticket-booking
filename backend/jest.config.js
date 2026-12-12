// MongoDB adapters are only exercised when a real database is available
// (MONGODB_TEST_URI, set in CI). Without it they are excluded from coverage
// instead of silently dragging the numbers down.
const mongoAvailable = Boolean(process.env.MONGODB_TEST_URI);
const mongoOnly = ['!src/repositories/mongo/**', '!src/infrastructure/**'];

/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  setupFiles: ['<rootDir>/tests/setupEnv.js'],
  collectCoverageFrom: ['src/**/*.js', '!src/server.js', '!src/config/**', ...(mongoAvailable ? [] : mongoOnly)],
  coverageReporters: ['text', 'text-summary', 'lcov'],
  coverageThreshold: {
    global: { branches: 85, functions: 90, lines: 90, statements: 90 },
  },
};
