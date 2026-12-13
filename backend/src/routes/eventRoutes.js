const { Router } = require('express');
const validate = require('../middleware/validate');
const { requireRole } = require('../middleware/auth');
const { ROLES } = require('../domain/constants');
const {
  idParams,
  createEventSchema,
  updateEventSchema,
  searchQuerySchema,
  paginationQuerySchema,
  addSeatsSchema,
} = require('../validation/eventSchemas');
const { bookTicketsSchema } = require('../validation/bookingSchemas');

/**
 * /api/events — every route here is already behind `authenticate`.
 * `/search` is declared before `/:id` so it is not captured as an id.
 */
const eventRoutes = ({ eventController, bookingController }) => {
  const router = Router();
  const adminOnly = requireRole(ROLES.ADMIN);

  router.get('/', validate({ query: paginationQuerySchema }), eventController.listUpcoming);
  router.get('/search', validate({ query: searchQuerySchema }), eventController.search);
  router.get('/:id', validate({ params: idParams }), eventController.getById);

  router.post('/', adminOnly, validate({ body: createEventSchema }), eventController.create);
  router.put('/:id', adminOnly, validate({ params: idParams, body: updateEventSchema }), eventController.update);
  router.delete('/:id', adminOnly, validate({ params: idParams }), eventController.remove);
  router.post('/:id/add-seats', adminOnly, validate({ params: idParams, body: addSeatsSchema }), eventController.addSeats);

  router.post('/:id/book', validate({ params: idParams, body: bookTicketsSchema }), bookingController.book);
  return router;
};

module.exports = eventRoutes;
