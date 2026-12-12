const { randomUUID } = require('node:crypto');
const { ConflictError } = require('../../domain/errors');

/**
 * In-memory implementation of the UserRepository contract.
 * Used by fast unit/API tests; production uses MongoUserRepository.
 *
 * Contract:
 *   create({ name, email, passwordHash, role }) -> User
 *   findByEmail(email) -> User | null
 *   findById(id) -> User | null
 */
class InMemoryUserRepository {
  constructor() {
    /** @type {Map<string, object>} */
    this.users = new Map();
  }

  async create(data) {
    if (await this.findByEmail(data.email)) {
      throw new ConflictError('An account with this email already exists');
    }
    const user = { id: randomUUID(), ...data, createdAt: new Date() };
    this.users.set(user.id, user);
    return { ...user };
  }

  async findByEmail(email) {
    const found = [...this.users.values()].find((u) => u.email === email);
    return found ? { ...found } : null;
  }

  async findById(id) {
    const found = this.users.get(id);
    return found ? { ...found } : null;
  }
}

module.exports = InMemoryUserRepository;
