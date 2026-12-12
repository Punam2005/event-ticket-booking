const { randomUUID } = require('node:crypto');
const { runRepositoryContract } = require('./repositoryContract');
const { createInMemoryRepositories } = require('../../src/repositories/memory');

runRepositoryContract('In-memory', {
  createRepositories: async () => createInMemoryRepositories(),
  makeId: () => randomUUID(),
});
