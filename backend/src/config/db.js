const { PrismaClient } = require('@prisma/client');

// Membuat satu instance PrismaClient untuk digunakan di seluruh aplikasi
const prisma = new PrismaClient();

module.exports = prisma;