const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const AuthController = require('./controllers/AuthController');
const authRoutes = require('./routes/authRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

/**
 * Builds the Express application from an already-wired container.
 * Keeping construction separate from `listen()` lets tests run the app
 * in-process with supertest.
 */
const createApp = (container, { corsOrigin = '*', logger = console } = {}) => {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes(new AuthController(container)));

  app.use(notFoundHandler);
  app.use(errorHandler(logger));
  return app;
};

module.exports = { createApp };
