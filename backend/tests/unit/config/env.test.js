const { loadConfig } = require('../../../src/config/env');

describe('loadConfig', () => {
  const base = { MONGODB_URI: 'mongodb://db/app', JWT_SECRET: 'a-very-long-secret-value-123456' };

  it('applies sensible defaults', () => {
    const config = loadConfig({ ...base, NODE_ENV: 'development' });

    expect(config).toMatchObject({
      port: 4000,
      mongoUri: 'mongodb://db/app',
      jwtExpiresIn: '1d',
      bcryptRounds: 10,
      corsOrigin: ['http://localhost:5173'],
    });
  });

  it('parses a comma separated CORS list and numeric port', () => {
    const config = loadConfig({ ...base, PORT: '8080', CORS_ORIGIN: 'https://a.app, https://b.app' });

    expect(config.port).toBe(8080);
    expect(config.corsOrigin).toEqual(['https://a.app', 'https://b.app']);
  });

  it('requires a database URI', () => {
    expect(() => loadConfig({ JWT_SECRET: base.JWT_SECRET })).toThrow(/MONGODB_URI/);
  });

  it('refuses to start in production without a strong JWT secret', () => {
    expect(() => loadConfig({ ...base, NODE_ENV: 'production', JWT_SECRET: 'short' })).toThrow(/JWT_SECRET/);
  });

  it('falls back to a development secret outside production', () => {
    const config = loadConfig({ MONGODB_URI: base.MONGODB_URI, NODE_ENV: 'development' });
    expect(config.jwtSecret).toEqual(expect.any(String));
  });
});
