const AuthService = require('./services/AuthService');
const BcryptPasswordHasher = require('./security/BcryptPasswordHasher');
const JwtTokenService = require('./security/JwtTokenService');

const systemClock = { now: () => new Date() };

/**
 * Composition root: the single place where concrete implementations are
 * chosen and wired together. Everything else receives its dependencies.
 *
 * @param {object} deps
 * @param {object} deps.repositories user/event/booking repositories
 * @param {{ now: () => Date }} [deps.clock]
 * @param {{ jwtSecret: string, jwtExpiresIn?: string, bcryptRounds?: number }} deps.config
 */
const buildContainer = ({ repositories, clock = systemClock, config }) => {
  const tokenService = new JwtTokenService({ secret: config.jwtSecret, expiresIn: config.jwtExpiresIn });
  const passwordHasher = new BcryptPasswordHasher({ rounds: config.bcryptRounds });

  const authService = new AuthService({
    userRepository: repositories.userRepository,
    passwordHasher,
    tokenService,
  });

  return { tokenService, authService };
};

module.exports = { buildContainer, systemClock };
