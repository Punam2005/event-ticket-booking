const bcrypt = require('bcryptjs');

/** Hashes and verifies passwords. Isolated so the algorithm can be swapped. */
class BcryptPasswordHasher {
  constructor({ rounds = 10 } = {}) {
    this.rounds = rounds;
  }

  hash(plain) {
    return bcrypt.hash(plain, this.rounds);
  }

  compare(plain, hash) {
    return bcrypt.compare(plain, hash);
  }
}

module.exports = BcryptPasswordHasher;
