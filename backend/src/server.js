/**
 * Production entry point: load config, connect to MongoDB, wire the
 * container with Mongo repositories and start listening.
 */
require('dotenv').config();
const morgan = require('morgan');
const { loadConfig } = require('./config/env');
const { connectDatabase, disconnectDatabase } = require('./infrastructure/database');
const { createMongoRepositories } = require('./repositories/mongo');
const { buildContainer } = require('./container');
const { createApp } = require('./app');

const start = async () => {
  const config = loadConfig();
  await connectDatabase(config.mongoUri);

  const container = buildContainer({ repositories: createMongoRepositories(), config });
  const app = createApp(container, {
    corsOrigin: config.corsOrigin,
    requestLogger: morgan(config.isProduction ? 'combined' : 'dev'),
  });

  const server = app.listen(config.port, () => {
    console.log(`API listening on http://localhost:${config.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close();
    await disconnectDatabase();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
};

start().catch((error) => {
  console.error('Failed to start server:', error.message);
  process.exit(1);
});
