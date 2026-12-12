const AuthService = require('./services/AuthService');
const EventService = require('./services/EventService');
const BookingService = require('./services/BookingService');
const BcryptPasswordHasher = require('./security/BcryptPasswordHasher');
const JwtTokenService = require('./security/JwtTokenService');

const systemClock = { now: () => new Date() };

/**
 * Composition root: the single place where concrete implementations are
 * chosen and wired together. Everything else receives its dependencies.
 *
 * @param {object} deps
 * @param {{ userRepository: object, eventRepository: object, bookingRepository: object }} deps.repositories
 * @param {{ now: () => Date }} [deps.clock]
 * @param {{ jwtSecret: string, jwtExpiresIn?: string, bcryptRounds?: number }} deps.config
 */
const buildContainer = ({ repositories, clock = systemClock, config }) => {
  const { userRepository, eventRepository, bookingRepository } = repositories;
  const tokenService = new JwtTokenService({ secret: config.jwtSecret, expiresIn: config.jwtExpiresIn });
  const passwordHasher = new BcryptPasswordHasher({ rounds: config.bcryptRounds });

  return {
    tokenService,
    authService: new AuthService({ userRepository, passwordHasher, tokenService }),
    eventService: new EventService({ eventRepository, bookingRepository, clock }),
    bookingService: new BookingService({ eventRepository, bookingRepository, clock }),
  };
};

module.exports = { buildContainer, systemClock };
