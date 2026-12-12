/**
 * Single source of truth for "has this event started?".
 * An event that starts exactly now counts as started (no booking/cancelling).
 *
 * @param {Date} startsAt
 * @param {Date} now
 */
const hasStarted = (startsAt, now) => new Date(startsAt).getTime() <= now.getTime();

module.exports = { hasStarted };
