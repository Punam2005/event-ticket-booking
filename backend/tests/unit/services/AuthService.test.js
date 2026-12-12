const AuthService = require('../../../src/services/AuthService');
const InMemoryUserRepository = require('../../../src/repositories/memory/InMemoryUserRepository');
const BcryptPasswordHasher = require('../../../src/security/BcryptPasswordHasher');
const JwtTokenService = require('../../../src/security/JwtTokenService');
const { ConflictError, UnauthorizedError } = require('../../../src/domain/errors');

describe('AuthService', () => {
  let authService;
  let userRepository;
  let tokenService;

  beforeEach(() => {
    userRepository = new InMemoryUserRepository();
    tokenService = new JwtTokenService({ secret: 'unit-secret', expiresIn: '1h' });
    authService = new AuthService({
      userRepository,
      passwordHasher: new BcryptPasswordHasher({ rounds: 4 }),
      tokenService,
    });
  });

  const validUser = { name: 'Asha Rao', email: 'Asha@Example.com', password: 'secret123' };

  describe('register', () => {
    it('creates a user with the "user" role and returns a token', async () => {
      const result = await authService.register(validUser);

      expect(result.user).toMatchObject({ name: 'Asha Rao', email: 'asha@example.com', role: 'user' });
      expect(result.user.id).toBeDefined();
      expect(typeof result.token).toBe('string');
    });

    it('never exposes the password hash', async () => {
      const { user } = await authService.register(validUser);

      expect(user).not.toHaveProperty('passwordHash');
      expect(user).not.toHaveProperty('password');
    });

    it('stores a hash rather than the plain password', async () => {
      await authService.register(validUser);

      const stored = await userRepository.findByEmail('asha@example.com');
      expect(stored.passwordHash).toBeDefined();
      expect(stored.passwordHash).not.toBe(validUser.password);
    });

    it('rejects an email that is already registered (case-insensitive)', async () => {
      await authService.register(validUser);

      await expect(
        authService.register({ ...validUser, email: 'ASHA@example.com' }),
      ).rejects.toThrow(ConflictError);
    });

    it('issues a token that encodes the user id and role', async () => {
      const { token, user } = await authService.register(validUser);

      expect(tokenService.verify(token)).toMatchObject({ sub: user.id, role: 'user' });
    });
  });

  describe('getUserById', () => {
    it('returns the public view of an existing user', async () => {
      const { user } = await authService.register(validUser);

      await expect(authService.getUserById(user.id)).resolves.toEqual(user);
    });

    it('returns null for an unknown id', async () => {
      await expect(authService.getUserById('nope')).resolves.toBeNull();
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await authService.register(validUser);
    });

    it('returns a token for valid credentials', async () => {
      const result = await authService.login({ email: 'asha@example.com', password: 'secret123' });

      expect(result.user.email).toBe('asha@example.com');
      expect(typeof result.token).toBe('string');
    });

    it('rejects a wrong password with a generic message', async () => {
      await expect(
        authService.login({ email: 'asha@example.com', password: 'wrong-pass' }),
      ).rejects.toThrow(new UnauthorizedError('Invalid email or password'));
    });

    it('rejects an unknown email with the same generic message', async () => {
      await expect(
        authService.login({ email: 'nobody@example.com', password: 'secret123' }),
      ).rejects.toThrow(new UnauthorizedError('Invalid email or password'));
    });
  });
});
