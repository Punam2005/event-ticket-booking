const { ConflictError, UnauthorizedError } = require('../domain/errors');
const { ROLES } = require('../domain/constants');

const INVALID_CREDENTIALS = 'Invalid email or password';

/** Removes secrets before a user leaves the service layer. */
const toPublicUser = ({ id, name, email, role }) => ({ id, name, email, role });

const normaliseEmail = (email) => email.trim().toLowerCase();

/**
 * Registration and login use cases.
 * Depends only on abstractions (repository, hasher, token service) so each
 * can be replaced or faked independently (Dependency Inversion).
 */
class AuthService {
  constructor({ userRepository, passwordHasher, tokenService }) {
    this.userRepository = userRepository;
    this.passwordHasher = passwordHasher;
    this.tokenService = tokenService;
  }

  async register({ name, email, password }) {
    const normalisedEmail = normaliseEmail(email);
    if (await this.userRepository.findByEmail(normalisedEmail)) {
      throw new ConflictError('An account with this email already exists');
    }

    const user = await this.userRepository.create({
      name: name.trim(),
      email: normalisedEmail,
      passwordHash: await this.passwordHasher.hash(password),
      role: ROLES.USER,
    });

    return this.#session(user);
  }

  async login({ email, password }) {
    const user = await this.userRepository.findByEmail(normaliseEmail(email));
    // Same message for unknown email and wrong password, to avoid account enumeration.
    if (!user || !(await this.passwordHasher.compare(password, user.passwordHash))) {
      throw new UnauthorizedError(INVALID_CREDENTIALS);
    }
    return this.#session(user);
  }

  /** Used by the auth middleware to make sure a token's user still exists. */
  async getUserById(id) {
    const user = await this.userRepository.findById(id);
    return user ? toPublicUser(user) : null;
  }

  #session(user) {
    return { token: this.tokenService.issue(user), user: toPublicUser(user) };
  }
}

module.exports = AuthService;
module.exports.toPublicUser = toPublicUser;
