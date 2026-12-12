const { Router } = require('express');
const validate = require('../middleware/validate');
const { registerSchema, loginSchema } = require('../validation/authSchemas');

/** @param {import('../controllers/AuthController')} controller */
const authRoutes = (controller) => {
  const router = Router();
  router.post('/register', validate({ body: registerSchema }), controller.register);
  router.post('/login', validate({ body: loginSchema }), controller.login);
  return router;
};

module.exports = authRoutes;
