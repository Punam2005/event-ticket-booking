/** Builders for valid domain input. Override only what a test cares about. */
let sequence = 0;

const eventInput = (overrides = {}) => {
  sequence += 1;
  return {
    code: `EVT-${sequence}`,
    name: `Sample Event ${sequence}`,
    venue: 'Kalinga Stadium',
    category: 'concert',
    dateTime: new Date('2030-03-01T18:00:00.000Z'),
    price: 499,
    seatsAvailable: 100,
    description: 'An evening to remember',
    ...overrides,
  };
};

module.exports = { eventInput };
