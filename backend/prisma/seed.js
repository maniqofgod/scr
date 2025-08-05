const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Memulai proses seeding...');

  // Hapus data lama (opsional, baik untuk pengembangan)
  await prisma.apifyApiKey.deleteMany({});
  await prisma.user.deleteMany({});
  console.log('Data pengguna dan kunci API lama dihapus.');

  // Buat pengguna admin
  const salt = await bcrypt.genSalt(10);
  const adminPasswordHash = await bcrypt.hash('admin123', salt);

  const adminUser = await prisma.user.create({
    data: {
      username: 'admin',
      passwordHash: adminPasswordHash,
      role: 'admin',
    },
  });
  console.log('Pengguna admin berhasil dibuat:', adminUser);

  // Buat pengguna biasa
  const userPasswordHash = await bcrypt.hash('user123', salt);
  const regularUser = await prisma.user.create({
    data: {
        username: 'user',
        passwordHash: userPasswordHash,
        role: 'user',
    }
  });
  console.log('Pengguna biasa berhasil dibuat:', regularUser);

  // Tambahkan kunci API Apify default
  await prisma.apifyApiKey.create({
    data: {
      key: 'YOUR_APIFY_TOKEN', // Ganti dengan kunci API Apify Anda yang sebenarnya
      isActive: true,
      user: {
        connect: { id: adminUser.id },
      },
    },
  });
  console.log('Kunci API Apify default berhasil ditambahkan.');


  console.log('Seeding selesai.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });