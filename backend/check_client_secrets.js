const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkClientSecrets() {
  try {
    const secrets = await prisma.clientSecret.findMany({
      where: {
        platform: 'youtube',
        isActive: true
      }
    });

    console.log('YouTube Client Secrets aktif:');
    console.log('================================');
    secrets.forEach(secret => {
      console.log(`ID: ${secret.id}`);
      console.log(`Name: ${secret.name}`);
      console.log(`Client ID: ${secret.clientId}`);
      console.log(`Platform: ${secret.platform}`);
      console.log(`Active: ${secret.isActive}`);
      console.log('--------------------------------');
    });

    if (secrets.length === 0) {
      console.log('❌ TIDAK ADA client secret YouTube yang aktif!');
      console.log('Solusi: Tambahkan client secret YouTube di admin panel');
    } else {
      console.log(`✅ Ada ${secrets.length} client secret YouTube aktif`);
    }

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkClientSecrets();