const { z } = require('zod');
const { EVENT_CATEGORIES } = require('../domain/constants');
const { paginationFields, paginationQuerySchema } = require('./paginationSchema');

const MAX_PRICE = 1_000_000;
const MAX_SEATS = 1_000_000;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

const roundToCents = (value) => Math.round(value * 100) / 100;

/** Query strings arrive as '' when a filter is cleared; treat that as "not provided". */
const optionalQuery = (schema) => z.preprocess((v) => (v === '' ? undefined : v), schema.optional());

const idParams = z.object({ id: z.string().trim().min(1) });

const eventFields = {
  code: z
    .string()
    .trim()
    .min(2, 'Event code must be at least 2 characters')
    .max(20, 'Event code must be at most 20 characters')
    .regex(/^[A-Za-z0-9_-]+$/, 'Event code may only contain letters, digits, "-" and "_"'),
  name: z.string().trim().min(1, 'Name is required').max(120),
  venue: z.string().trim().min(1, 'Venue is required').max(160),
  category: z.enum(EVENT_CATEGORIES, { error: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}` }),
  dateTime: z.coerce.date({ error: 'Must be a valid date and time' }),
  price: z
    .number({ error: 'Price must be a number' })
    .min(0, 'Price cannot be negative')
    .max(MAX_PRICE)
    .transform(roundToCents),
  seatsAvailable: z
    .number({ error: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .min(0, 'Seats cannot be negative')
    .max(MAX_SEATS),
  description: z.string().trim().max(1000).optional(),
};

const createEventSchema = z.object(eventFields);

const updateEventSchema = z
  .object(eventFields)
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, { message: 'Provide at least one field to update' });

/** A date-only "to" (e.g. 2030-03-31) should include the whole of that day. */
const endOfDayIfDateOnly = (value) => (typeof value === 'string' && DATE_ONLY.test(value) ? `${value}T23:59:59.999Z` : value);

const searchQuerySchema = z
  .object({
    ...paginationFields,
    q: optionalQuery(z.string().trim().max(100)),
    venue: optionalQuery(z.string().trim().max(100)),
    category: optionalQuery(eventFields.category),
    from: optionalQuery(z.coerce.date({ error: '"from" must be a valid date' })),
    to: z.preprocess(
      (v) => (v === '' ? undefined : endOfDayIfDateOnly(v)),
      z.coerce.date({ error: '"to" must be a valid date' }).optional(),
    ),
    minPrice: optionalQuery(z.coerce.number().min(0, 'minPrice cannot be negative')),
    maxPrice: optionalQuery(z.coerce.number().min(0, 'maxPrice cannot be negative')),
  })
  .refine((c) => c.minPrice === undefined || c.maxPrice === undefined || c.minPrice <= c.maxPrice, {
    message: 'minPrice cannot be greater than maxPrice',
    path: ['minPrice'],
  })
  .refine((c) => !c.from || !c.to || c.from <= c.to, {
    message: '"from" date cannot be after "to" date',
    path: ['from'],
  });

const addSeatsSchema = z.object({
  seats: z
    .number({ error: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .min(1, 'Add at least 1 seat')
    .max(MAX_SEATS),
});

module.exports = { idParams, createEventSchema, updateEventSchema, searchQuerySchema, paginationQuerySchema, addSeatsSchema };
