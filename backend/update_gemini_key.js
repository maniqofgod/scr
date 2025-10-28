const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function updateGeminiKey() {
  try {
    const newKey = 'AIzaSyA7LnDQw3Ox9Ws2ozsOhDQA5he7_-E1rp4';

    // Update the active Gemini key
    const updatedKey = await prisma.geminiApiKey.updateMany({
      where: { isActive: true },
      data: {
        key: newKey,
        isValid: null, // Reset validation status
        lastValidated: null
      }
    });

    console.log('✅ Gemini API key updated successfully');

    // Get the updated key info
    const activeKey = await prisma.geminiApiKey.findFirst({
      where: { isActive: true }
    });

    if (activeKey) {
      console.log('🔑 New key:', '...', activeKey.key.slice(-8));
    }

  } catch (error) {
    console.error('❌ Error updating Gemini key:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

updateGeminiKey();