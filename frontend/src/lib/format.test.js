import { formatPrice, formatDateParts, toDateTimeLocal } from './format';

describe('format', () => {
  it('formats rupees with Indian digit grouping', () => {
    expect(formatPrice(149999)).toBe('₹1,49,999');
    expect(formatPrice(249.5)).toBe('₹249.50');
    expect(formatPrice(0)).toBe('Free');
  });

  it('splits a date into stub-friendly parts', () => {
    const parts = formatDateParts('2030-02-01T18:30:00Z', 'UTC');
    expect(parts).toMatchObject({ day: '1', month: 'Feb', weekday: 'Fri', time: '6:30 pm', year: '2030' });
  });

  it('converts an ISO date to a datetime-local input value in local time', () => {
    const iso = new Date(2030, 1, 1, 18, 5).toISOString();
    expect(toDateTimeLocal(iso)).toBe('2030-02-01T18:05');
  });
});
