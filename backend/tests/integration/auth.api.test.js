const request = require('supertest');
const { buildTestApp } = require('../helpers/testApp');

describe('Auth API', () => {
  let app;

  beforeEach(() => {
    ({ app } = buildTestApp());
  });

  const registration = { name: 'Ravi Kumar', email: 'ravi@example.com', password: 'password1' };

  describe('POST /api/auth/register', () => {
    it('registers a user and returns 201 with a token', async () => {
      const res = await request(app).post('/api/auth/register').send(registration);

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({ name: 'Ravi Kumar', email: 'ravi@example.com', role: 'user' });
    });

    it('ignores any attempt to self-assign the admin role', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...registration, role: 'admin' });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });

    it.each([
      ['missing name', { email: 'a@b.com', password: 'password1' }, 'name'],
      ['invalid email', { name: 'A', email: 'not-an-email', password: 'password1' }, 'email'],
      ['short password', { name: 'A', email: 'a@b.com', password: 'short' }, 'password'],
    ])('returns 400 for %s', async (_label, body, field) => {
      const res = await request(app).post('/api/auth/register').send(body);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field })]),
      );
    });

    it('returns 409 when the email is already registered', async () => {
      await request(app).post('/api/auth/register').send(registration);

      const res = await request(app).post('/api/auth/register').send(registration);

      expect(res.status).toBe(409);
      expect(res.body.error.message).toMatch(/already exists/i);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send(registration);
    });

    it('returns 200 and a token for valid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'ravi@example.com', password: 'password1' });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
    });

    it('returns 401 for a wrong password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'ravi@example.com', password: 'wrong-password' });

      expect(res.status).toBe(401);
      expect(res.body.error.message).toBe('Invalid email or password');
    });

    it('returns 400 when the body is incomplete', async () => {
      const res = await request(app).post('/api/auth/login').send({ email: 'ravi@example.com' });

      expect(res.status).toBe(400);
    });
  });

  describe('platform behaviour', () => {
    it('exposes a health check', async () => {
      const res = await request(app).get('/api/health');

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
    });

    it('returns a JSON 404 for unknown routes', async () => {
      const res = await request(app).get('/api/does-not-exist');

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('returns 400 for malformed JSON', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{"email":');

      expect(res.status).toBe(400);
    });
  });
});
