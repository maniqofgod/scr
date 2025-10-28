const axios = require('axios');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testGeminiKey() {
  try {
    const activeKey = await prisma.geminiApiKey.findFirst({
      where: { isActive: true }
    });

    if (!activeKey) {
      console.log('❌ No active Gemini key found');
      return;
    }

    console.log('🔍 Testing key:', '...', activeKey.key.slice(-8));

    const response = await axios.post('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', {
      contents: [{
        parts: [{
          text: 'Say hello'
        }]
      }]
    }, {
      params: { key: activeKey.key },
      headers: { 'Content-Type': 'application/json' },
      timeout: 10000
    });

    console.log('✅ Gemini API key is valid');

    // Update database valid status
    await prisma.geminiApiKey.update({
      where: { id: activeKey.id },
      data: {
        isValid: true,
        lastValidated: new Date()
      }
    });

    console.log('✅ Database updated with valid status');

  } catch (error) {
    console.log('❌ Gemini API key is invalid:', error.response?.data?.error?.message || error.message);

    // Update database invalid status
    if (activeKey) {
      await prisma.geminiApiKey.update({
        where: { id: activeKey.id },
        data: {
          isValid: false,
          lastValidated: new Date()
        }
      });

      console.log('❌ Database updated with invalid status');
    }
  } finally {
    await prisma.$disconnect();
  }
}

testGeminiKey().catch(console.error);