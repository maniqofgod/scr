const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const prisma = new PrismaClient();

// Fungsi enkripsi untuk Facebook secret
function encryptSecret(secret) {
  const algorithm = 'aes-256-cbc';
  const key = process.env.FACEBOOK_ENCRYPTION_KEY || 'fallback-key-change-in-production-32-char';
  const iv = crypto.randomBytes(16);

  const cipher = crypto.createCipheriv(algorithm, Buffer.from(key.padEnd(32, '0').substring(0, 32)), iv);
  let encrypted = cipher.update(secret, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  return {
    encrypted,
    iv: iv.toString('hex')
  };
}

async function main() {
  console.log('Memulai proses seeding...');

  // Hapus data lama (opsional, baik untuk pengembangan)
  await prisma.facebookConfig.deleteMany({});
  await prisma.apifyApiKey.deleteMany({});
  await prisma.user.deleteMany({});
  console.log('Data lama berhasil dihapus.');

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

  // Tambahkan konfigurasi Facebook OAuth default
  const defaultFacebookAppId = process.env.FACEBOOK_APP_ID || '1359631365578153';
  const defaultFacebookSecret = process.env.FACEBOOK_APP_SECRET || 'your-facebook-app-secret-here';

  // Enkripsi secret sebelum menyimpan
  const { encrypted: encryptedSecret, iv } = encryptSecret(defaultFacebookSecret);

  await prisma.facebookConfig.create({
    data: {
      appId: defaultFacebookAppId,
      appSecret: encryptedSecret,
      iv,
      isActive: true,
    },
  });
  console.log('Konfigurasi Facebook OAuth default berhasil ditambahkan.');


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