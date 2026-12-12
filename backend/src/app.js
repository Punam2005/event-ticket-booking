const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { buildApiRouter } = require('./routes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

/**
 * Builds the Express application from an already-wired container.
 * Keeping construction separate from `listen()` lets tests run the app
 * in-process with supertest.
 */
const createApp = (container, { corsOrigin = '*', logger = console, requestLogger } = {}) => {
  const app = express();

  if (requestLogger) app.use(requestLogger);
  app.use(helmet());
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: '100kb' }));

  app.use('/api', buildApiRouter(container));

  app.use(notFoundHandler);
  app.use(errorHandler(logger));
  return app;
};

module.exports = { createApp };
