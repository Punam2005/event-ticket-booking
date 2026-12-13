const { z } = require('zod');

/** Query strings arrive as '' when a filter is cleared; treat that as "not provided". */
const optionalQuery = (schema) => z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

module.exports = { optionalQuery };
