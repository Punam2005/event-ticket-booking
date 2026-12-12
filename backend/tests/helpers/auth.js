/**
 * Creates a user directly in the repository and returns a bearer header for it.
 * Bypasses the register endpoint so tests can create admins.
 */
const createUserWithToken = async ({ repositories, container }, { role = 'user', email } = {}) => {
  const user = await repositories.userRepository.create({
    name: `${role} tester`,
    email: email ?? `${role}-${Math.random().toString(36).slice(2)}@example.com`,
    passwordHash: 'not-used',
    role,
  });
  return { user, auth: `Bearer ${container.tokenService.issue(user)}` };
};

module.exports = { createUserWithToken };
