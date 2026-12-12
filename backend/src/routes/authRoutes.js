const { Router } = require('express');
const validate = require('../middleware/validate');
const { registerSchema, loginSchema } = require('../validation/authSchemas');

/**
 * /api/auth
 * @param {import('../controllers/AuthController')} controller
 * @param {import('express').RequestHandler} authenticate
 */
const authRoutes = (controller, authenticate) => {
  const router = Router();
  router.post('/register', validate({ body: registerSchema }), controller.register);
  router.post('/login', validate({ body: loginSchema }), controller.login);
  router.get('/me', authenticate, controller.me);
  return router;
};

module.exports = authRoutes;
