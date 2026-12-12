// Deterministic configuration for every test run.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-do-not-use-in-prod';
process.env.JWT_EXPIRES_IN = '1h';
