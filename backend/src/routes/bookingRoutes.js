const { Router } = require('express');
const validate = require('../middleware/validate');
const { idParams } = require('../validation/eventSchemas');

/** /api/bookings — behind `authenticate`. */
const bookingRoutes = ({ bookingController }) => {
  const router = Router();
  router.get('/me', bookingController.listMine);
  router.post('/:id/cancel', validate({ params: idParams }), bookingController.cancel);
  return router;
};

module.exports = bookingRoutes;
