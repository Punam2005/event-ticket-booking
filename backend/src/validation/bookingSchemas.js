const { z } = require('zod');

const TICKETS_MESSAGE = 'Number of tickets must be a whole number of at least 1';

const bookTicketsSchema = z.object({
  tickets: z.number({ error: TICKETS_MESSAGE }).int(TICKETS_MESSAGE).min(1, TICKETS_MESSAGE),
});

module.exports = { bookTicketsSchema };
