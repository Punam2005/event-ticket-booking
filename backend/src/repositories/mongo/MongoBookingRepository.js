const BookingModel = require('./models/BookingModel');
const { isValidId, toDomain } = require('./mongoHelpers');
const { BOOKING_STATUS } = require('../../domain/constants');
const { ValidationError } = require('../../domain/errors');

/** MongoDB implementation of the BookingRepository contract. */
class MongoBookingRepository {
  async create(data) {
    const doc = await BookingModel.create(data);
    return toDomain(doc.toObject());
  }

  async findById(id) {
    if (!isValidId(id)) return null;
    return toDomain(await BookingModel.findById(id).lean());
  }

  async findByUser(userId) {
    if (!isValidId(userId)) return [];
    const docs = await BookingModel.find({ userId }).sort({ bookedAt: -1 }).lean();
    return docs.map(toDomain);
  }

  async findByUserPage(userId, { limit, cursor }) {
    if (!isValidId(userId)) return [];
    const filter = { userId };
    if (cursor) {
      if (!isValidId(cursor.id)) throw new ValidationError('Invalid pagination cursor');
      filter.$or = [
        { bookedAt: { $lt: cursor.date } },
        { bookedAt: cursor.date, _id: { $lt: cursor.id } },
      ];
    }
    const docs = await BookingModel.find(filter).sort({ bookedAt: -1, _id: -1 }).limit(limit + 1).lean();
    return docs.map(toDomain);
  }

  /** Atomic confirmed -> cancelled transition; returns null if it was not confirmed. */
  async markCancelled(id, cancelledAt) {
    if (!isValidId(id)) return null;
    const doc = await BookingModel.findOneAndUpdate(
      { _id: id, status: BOOKING_STATUS.CONFIRMED },
      { $set: { status: BOOKING_STATUS.CANCELLED, cancelledAt } },
      { returnDocument: 'after' },
    ).lean();
    return toDomain(doc);
  }

  async countConfirmedByEvent(eventId) {
    if (!isValidId(eventId)) return 0;
    return BookingModel.countDocuments({ eventId, status: BOOKING_STATUS.CONFIRMED });
  }
}

module.exports = MongoBookingRepository;
