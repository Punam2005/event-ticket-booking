const { z } = require('zod');

const optionalQuery = (schema) => z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

const paginationFields = {
  limit: optionalQuery(z.coerce.number().int().min(1).max(50)),
  cursor: optionalQuery(z.string().max(512)),
};

const paginationQuerySchema = z.object(paginationFields);

module.exports = { paginationFields, paginationQuerySchema };
