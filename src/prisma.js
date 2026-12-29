const { PrismaClient } = require('@prisma/client');

// One shared client, so the whole app uses one connection pool.
module.exports = new PrismaClient();
