const { Router } = require('express');
const AuthController = require('../controllers/AuthController');
const EventController = require('../controllers/EventController');
const BookingController = require('../controllers/BookingController');
const { authenticate } = require('../middleware/auth');
const authRoutes = require('./authRoutes');
const eventRoutes = require('./eventRoutes');
const bookingRoutes = require('./bookingRoutes');

/** Assembles all /api routes from the service container. */
const buildApiRouter = (container) => {
  const router = Router();
  const requireAuth = authenticate(container);

  const controllers = {
    eventController: new EventController(container),
    bookingController: new BookingController(container),
  };

  router.get('/health', (_req, res) => res.json({ status: 'ok' }));
  router.use('/auth', authRoutes(new AuthController(container), requireAuth));
  router.use('/events', requireAuth, eventRoutes(controllers));
  router.use('/bookings', requireAuth, bookingRoutes(controllers));
  return router;
};

module.exports = { buildApiRouter };
