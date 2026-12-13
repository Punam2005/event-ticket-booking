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
const CONNECTED = 1;

// A real database is slower than memory: the first connection and index builds
// can take several seconds on a CI runner, well past Jest's 5 s default. This must
// also exceed Mongoose's serverSelectionTimeoutMS (10 s) so a genuine connection
// failure reports the driver's real error instead of a generic hook timeout.
jest.setTimeout(30_000);

describeIfMongo('MongoDB', () => {
  runRepositoryContract('MongoDB', {
    beforeAll: async () => {
      await connectDatabase(uri);
    },
    afterAll: async () => {
      // Only clean up if we actually connected; otherwise dropDatabase would wait forever.
      if (mongoose.connection.readyState === CONNECTED) await mongoose.connection.dropDatabase();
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
