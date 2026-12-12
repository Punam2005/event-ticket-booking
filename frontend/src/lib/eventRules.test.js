import { bookingBlockReason, hasStarted, isSoldOut, maxTicketsFor } from './eventRules';

const now = new Date('2030-01-01T10:00:00Z');
const event = (overrides = {}) => ({ seatsAvailable: 10, dateTime: '2030-02-01T18:00:00Z', ...overrides });

describe('eventRules', () => {
  it('detects a sold out event', () => {
    expect(isSoldOut(event({ seatsAvailable: 0 }))).toBe(true);
    expect(isSoldOut(event())).toBe(false);
  });

  it('treats an event starting right now as started', () => {
    expect(hasStarted(event({ dateTime: now.toISOString() }), now)).toBe(true);
    expect(hasStarted(event(), now)).toBe(false);
  });

  it('explains why booking is blocked, preferring "started" over "sold out"', () => {
    expect(bookingBlockReason(event(), now)).toBeNull();
    expect(bookingBlockReason(event({ seatsAvailable: 0 }), now)).toBe('sold-out');
    expect(bookingBlockReason(event({ seatsAvailable: 0, dateTime: '2029-01-01T00:00:00Z' }), now)).toBe('started');
  });

  it('caps the ticket picker at the seats available and a per-order limit', () => {
    expect(maxTicketsFor(event({ seatsAvailable: 3 }))).toBe(3);
    expect(maxTicketsFor(event({ seatsAvailable: 500 }))).toBe(10);
  });
});
