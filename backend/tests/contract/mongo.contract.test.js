/**
 * Runs the repository contract against a real MongoDB.
 * Enabled when MONGODB_TEST_URI is set (CI provides a mongo service container):
 *   MONGODB_TEST_URI=mongodb://127.0.0.1:27017/event_booking_test npm test
 */
const mongoose = require('mongoose');
const { runRepositoryContract } = require('./repositoryContract');
const { createMongoRepositories } = require('../../src/repositories/mongo');
const { connectDatabase, disconnectDatabase } = require('../../src/infrastructure/database');

const uri = process.env.MONGODB_TEST_URI;
const describeIfMongo = uri ? describe : describe.skip;

describeIfMongo('MongoDB', () => {
  runRepositoryContract('MongoDB', {
    beforeAll: async () => {
      await connectDatabase(uri);
    },
    afterAll: async () => {
      await mongoose.connection.dropDatabase();
      await disconnectDatabase();
    },
    createRepositories: async () => {
      const repositories = createMongoRepositories();
      await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
      await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));
      return repositories;
    },
    makeId: () => new mongoose.Types.ObjectId().toString(),
  });
});
