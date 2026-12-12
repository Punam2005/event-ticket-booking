const express = require('express');
const request = require('supertest');
const { errorHandler } = require('../../../src/middleware/errorHandler');
const JwtTokenService = require('../../../src/security/JwtTokenService');

describe('errorHandler', () => {
  it('hides unexpected errors behind a generic 500 and logs them', async () => {
    const logger = { error: jest.fn() };
    const app = express();
    app.get('/boom', () => {
      throw new Error('database password is hunter2');
    });
    app.use(errorHandler(logger));

    const res = await request(app).get('/boom');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } });
    expect(JSON.stringify(res.body)).not.toMatch(/hunter2/);
    expect(logger.error).toHaveBeenCalled();
  });
});

describe('JwtTokenService', () => {
  it('refuses to start without a secret', () => {
    expect(() => new JwtTokenService({})).toThrow(/secret/);
  });

  it('rejects tokens signed with a different secret', () => {
    const token = new JwtTokenService({ secret: 'one' }).issue({ id: 'u', role: 'user' });
    expect(() => new JwtTokenService({ secret: 'two' }).verify(token)).toThrow('Invalid or expired token');
  });
});
