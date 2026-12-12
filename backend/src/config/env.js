const DEV_JWT_SECRET = 'dev-only-insecure-secret-change-me';
const MIN_PROD_SECRET_LENGTH = 24;

/**
 * Reads and validates configuration from environment variables.
 * Fails fast at startup instead of failing on the first request.
 *
 * @param {NodeJS.ProcessEnv} env
 */
const loadConfig = (env = process.env) => {
  const isProduction = env.NODE_ENV === 'production';

  if (!env.MONGODB_URI) throw new Error('MONGODB_URI environment variable is required');

  const jwtSecret = env.JWT_SECRET || (isProduction ? '' : DEV_JWT_SECRET);
  if (isProduction && jwtSecret.length < MIN_PROD_SECRET_LENGTH) {
    throw new Error(`JWT_SECRET must be at least ${MIN_PROD_SECRET_LENGTH} characters in production`);
  }

  return {
    isProduction,
    port: Number(env.PORT) || 4000,
    mongoUri: env.MONGODB_URI,
    jwtSecret,
    jwtExpiresIn: env.JWT_EXPIRES_IN || '1d',
    bcryptRounds: Number(env.BCRYPT_ROUNDS) || 10,
    corsOrigin: (env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((o) => o.trim()).filter(Boolean),
  };
};

module.exports = { loadConfig };
