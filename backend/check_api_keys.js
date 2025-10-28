const { PrismaClient } = require('@prisma/client');

async function checkApiKeys() {
  const prisma = new PrismaClient();

  try {
    console.log('Mengecek Apify API Keys di database...');

    const allKeys = await prisma.apifyApiKey.findMany();
    console.log('Semua Apify API Keys:', JSON.stringify(allKeys, null, 2));

    const activeKey = await prisma.apifyApiKey.findFirst({
      where: { isActive: true }
    });
    console.log('Apify API Key aktif:', activeKey ? JSON.stringify(activeKey, null, 2) : 'Tidak ada key aktif');

    if (!activeKey) {
      console.log('PERINGATAN: Tidak ada Apify API Key aktif. Scraper tidak akan berfungsi!');
    } else {
      console.log('✅ Apify API Key aktif ditemukan.');
    }

  } catch (error) {
    console.error('Error saat mengecek database:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkApiKeys();