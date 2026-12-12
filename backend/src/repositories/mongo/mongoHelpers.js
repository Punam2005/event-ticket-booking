const { isValidObjectId } = require('mongoose');
const { ConflictError } = require('../../domain/errors');

const DUPLICATE_KEY = 11000;

/** Mongo ids are only valid as 24-char hex; anything else can never match. */
const isValidId = (id) => typeof id === 'string' && isValidObjectId(id) && /^[a-f\d]{24}$/i.test(id);

/**
 * Converts a lean Mongo document to a plain domain object:
 * `_id` -> `id`, ObjectId references -> strings, internals removed.
 */
const toDomain = (doc) => {
  if (!doc) return null;
  const { _id, __v, createdAt, updatedAt, ...rest } = doc; // eslint-disable-line no-unused-vars
  const plain = { id: _id.toString(), ...rest, ...(createdAt && { createdAt }) };
  for (const key of ['userId', 'eventId']) {
    if (plain[key]) plain[key] = plain[key].toString();
  }
  return plain;
};

/** Runs a write and turns a unique-index violation into a domain ConflictError. */
const translateDuplicateKey = async (operation, message) => {
  try {
    return await operation();
  } catch (error) {
    if (error?.code === DUPLICATE_KEY) throw new ConflictError(message(error));
    throw error;
  }
};

module.exports = { isValidId, toDomain, translateDuplicateKey };
