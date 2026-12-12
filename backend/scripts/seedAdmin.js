/**
 * Creates the first administrator (or promotes an existing account).
 * Admins cannot self-register through the API, by design.
 *
 *   ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=... npm run seed:admin
 */
require('dotenv').config();
const { loadConfig } = require('../src/config/env');
const { connectDatabase, disconnectDatabase } = require('../src/infrastructure/database');
const UserModel = require('../src/repositories/mongo/models/UserModel');
const BcryptPasswordHasher = require('../src/security/BcryptPasswordHasher');
const { ROLES } = require('../src/domain/constants');

const run = async () => {
  const { mongoUri, bcryptRounds } = loadConfig();
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || 'Administrator';
  if (!email || !password || password.length < 8) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 characters)');
  }

  await connectDatabase(mongoUri);
  const passwordHash = await new BcryptPasswordHasher({ rounds: bcryptRounds }).hash(password);
  await UserModel.findOneAndUpdate(
    { email },
    { $set: { role: ROLES.ADMIN, passwordHash }, $setOnInsert: { name, email } },
    { upsert: true },
  );
  console.log(`Admin ready: ${email}`);
};

run()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
