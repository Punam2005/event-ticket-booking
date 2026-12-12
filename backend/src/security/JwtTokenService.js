const jwt = require('jsonwebtoken');
const { UnauthorizedError } = require('../domain/errors');

/** Issues and verifies signed JWT access tokens. */
class JwtTokenService {
  constructor({ secret, expiresIn = '1d' }) {
    if (!secret) throw new Error('JwtTokenService requires a secret');
    this.secret = secret;
    this.expiresIn = expiresIn;
  }

  /** @param {{ id: string, role: string }} user */
  issue(user) {
    return jwt.sign({ role: user.role }, this.secret, { subject: user.id, expiresIn: this.expiresIn });
  }

  /** @returns {{ sub: string, role: string }} decoded payload */
  verify(token) {
    try {
      return jwt.verify(token, this.secret);
    } catch {
      throw new UnauthorizedError('Invalid or expired token');
    }
  }
}

module.exports = JwtTokenService;
