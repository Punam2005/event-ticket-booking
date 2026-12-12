/** HTTP adapter for authentication use cases. Holds no business logic. */
class AuthController {
  constructor({ authService }) {
    this.authService = authService;
  }

  register = async (req, res) => {
    const session = await this.authService.register(req.validated.body);
    res.status(201).json(session);
  };

  login = async (req, res) => {
    const session = await this.authService.login(req.validated.body);
    res.status(200).json(session);
  };

  me = async (req, res) => {
    res.json({ user: req.user });
  };
}

module.exports = AuthController;
