const MongoUserRepository = require('./MongoUserRepository');
const MongoEventRepository = require('./MongoEventRepository');
const MongoBookingRepository = require('./MongoBookingRepository');

/** Production repositories backed by MongoDB (requires an open connection). */
const createMongoRepositories = () => ({
  userRepository: new MongoUserRepository(),
  eventRepository: new MongoEventRepository(),
  bookingRepository: new MongoBookingRepository(),
});

module.exports = { createMongoRepositories };
