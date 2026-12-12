const { UnauthorizedError, ForbiddenError } = require('../domain/errors');

const BEARER = /^Bearer\s+(.+)$/i;

/**
 * Verifies the `Authorization: Bearer <jwt>` header and loads the user.
 * Loading the user (rather than trusting the token alone) means deleted
 * accounts and role changes take effect immediately.
 */
const authenticate = ({ tokenService, authService }) => async (req, _res, next) => {
  const match = BEARER.exec(req.headers.authorization ?? '');
  if (!match) throw new UnauthorizedError('Authentication required');

  const payload = tokenService.verify(match[1]);
  const user = await authService.getUserById(payload.sub);
  if (!user) throw new UnauthorizedError('Account no longer exists');

  req.user = user;
  next();
};

/** Allows the request through only if the authenticated user has one of `roles`. */
const requireRole = (...roles) => (req, _res, next) => {
  if (!roles.includes(req.user?.role)) {
    throw new ForbiddenError('This action requires administrator privileges');
  }
  next();
};

module.exports = { authenticate, requireRole };
