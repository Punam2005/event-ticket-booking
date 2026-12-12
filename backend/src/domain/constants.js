/** Shared enumerations used across services, validation and persistence. */
const ROLES = Object.freeze({ USER: 'user', ADMIN: 'admin' });

const EVENT_CATEGORIES = Object.freeze(['concert', 'conference', 'sports', 'theatre', 'comedy', 'workshop', 'other']);

const BOOKING_STATUS = Object.freeze({ CONFIRMED: 'confirmed', CANCELLED: 'cancelled' });

module.exports = { ROLES, EVENT_CATEGORIES, BOOKING_STATUS };
