/**
 * Single shared Prisma Client instance.
 * Import this file whenever you need to talk to the database.
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

module.exports = prisma;
