const EventModel = require('./models/EventModel');
const { isValidId, toDomain, translateDuplicateKey } = require('./mongoHelpers');
const { ValidationError } = require('../../domain/errors');
const { escapeRegex } = require('../../utils/escapeRegex');

const containsIgnoreCase = (text) => ({ $regex: escapeRegex(text), $options: 'i' });

/** Translates domain search criteria into a MongoDB filter. */
const buildFilter = ({ after, from, to, q, venue, category, minPrice, maxPrice } = {}) => {
  const filter = {};
  const dateTime = {};
  if (after) dateTime.$gt = after;
  if (from) dateTime.$gte = from;
  if (to) dateTime.$lte = to;
  if (Object.keys(dateTime).length) filter.dateTime = dateTime;

  const price = {};
  if (minPrice !== undefined) price.$gte = minPrice;
  if (maxPrice !== undefined) price.$lte = maxPrice;
  if (Object.keys(price).length) filter.price = price;

  if (q) filter.name = containsIgnoreCase(q);
  if (venue) filter.venue = containsIgnoreCase(venue);
  if (category) filter.category = category;
  return filter;
};

const duplicateCode = (code) => () => `Event code '${code}' already exists`;

/** MongoDB implementation of the EventRepository contract. */
class MongoEventRepository {
  async create(data) {
    const doc = await translateDuplicateKey(() => EventModel.create(data), duplicateCode(data.code));
    return toDomain(doc.toObject());
  }

  async findById(id) {
    if (!isValidId(id)) return null;
    return toDomain(await EventModel.findById(id).lean());
  }

  async findByCode(code) {
    return toDomain(await EventModel.findOne({ code }).lean());
  }

  async update(id, changes) {
    if (!isValidId(id)) return null;
    const doc = await translateDuplicateKey(
      () => EventModel.findByIdAndUpdate(id, { $set: changes }, { returnDocument: 'after', runValidators: true }).lean(),
      duplicateCode(changes.code),
    );
    return toDomain(doc);
  }

  async delete(id) {
    if (!isValidId(id)) return false;
    const result = await EventModel.deleteOne({ _id: id });
    return result.deletedCount === 1;
  }

  async search(criteria) {
    const docs = await EventModel.find(buildFilter(criteria)).sort({ dateTime: 1 }).lean();
    return docs.map(toDomain);
  }

  async searchPage(criteria, { limit, cursor }) {
    const filter = buildFilter(criteria);
    if (cursor) {
      if (!isValidId(cursor.id)) throw new ValidationError('Invalid pagination cursor');
      filter.$or = [
        { dateTime: { $gt: cursor.date } },
        { dateTime: cursor.date, _id: { $gt: cursor.id } },
      ];
    }
    const docs = await EventModel.find(filter).sort({ dateTime: 1, _id: 1 }).limit(limit + 1).lean();
    return docs.map(toDomain);
  }

  /**
   * Single atomic update: the filter only matches while enough seats remain,
   * so concurrent bookings cannot drive seatsAvailable below zero.
   */
  async decrementSeatsIfAvailable(id, count) {
    if (!isValidId(id)) return null;
    const doc = await EventModel.findOneAndUpdate(
      { _id: id, seatsAvailable: { $gte: count } },
      { $inc: { seatsAvailable: -count } },
      { returnDocument: 'after' },
    ).lean();
    return toDomain(doc);
  }

  async incrementSeats(id, count) {
    if (!isValidId(id)) return null;
    const doc = await EventModel.findByIdAndUpdate(id, { $inc: { seatsAvailable: count } }, { returnDocument: 'after' }).lean();
    return toDomain(doc);
  }
}

module.exports = MongoEventRepository;
module.exports.buildFilter = buildFilter;
