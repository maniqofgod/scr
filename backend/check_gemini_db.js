const { PrismaClient } = require('@prisma/client');

async function checkGeminiKeys() {
  const prisma = new PrismaClient();

  try {
    const geminiKeys = await prisma.geminiApiKey.findMany({
      orderBy: { createdAt: 'asc' }
    });

    console.log('Found Gemini API keys:', geminiKeys.length);

    geminiKeys.forEach(key => {
      console.log(`ID: ${key.id}, Active: ${key.isActive}, Valid: ${key.isValid}, Key: ...${key.key.slice(-8)}`);
    });

    if (geminiKeys.length === 0) {
      console.log('❌ No Gemini API keys found. Please add one in Admin panel.');
    } else if (!geminiKeys.some(k => k.isActive)) {
      console.log('❌ No active Gemini API key found. Please set one as active in Admin panel.');
    } else {
      console.log('✅ Active Gemini API key available.');
    }

  } catch (error) {
    console.error('Error checking Gemini keys:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkGeminiKeys();