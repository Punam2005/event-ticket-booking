const UserModel = require('./models/UserModel');
const { isValidId, toDomain, translateDuplicateKey } = require('./mongoHelpers');

/** MongoDB implementation of the UserRepository contract. */
class MongoUserRepository {
  async create(data) {
    const doc = await translateDuplicateKey(
      () => UserModel.create(data),
      () => 'An account with this email already exists',
    );
    return toDomain(doc.toObject());
  }

  async findByEmail(email) {
    return toDomain(await UserModel.findOne({ email }).lean());
  }

  async findById(id) {
    if (!isValidId(id)) return null;
    return toDomain(await UserModel.findById(id).lean());
  }
}

module.exports = MongoUserRepository;
