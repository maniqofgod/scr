const axios = require('axios');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function listGeminiModels() {
  try {
    const activeKey = await prisma.geminiApiKey.findFirst({
      where: { isActive: true }
    });

    if (!activeKey) {
      console.log('❌ No active Gemini key found');
      return;
    }

    console.log('🔍 Listing available models for key:', '...', activeKey.key.slice(-8));

    const response = await axios.get('https://generativelanguage.googleapis.com/v1beta/models', {
      params: { key: activeKey.key },
      headers: { 'Content-Type': 'application/json' },
      timeout: 10000
    });

    console.log('✅ Available models:');
    response.data.models.forEach(model => {
      console.log(`  - ${model.name} (supports: ${model.supportedGenerationMethods?.join(', ') || 'unknown'})`);
    });

  } catch (error) {
    console.log('❌ Error listing models:', error.response?.data?.error?.message || error.message);
  } finally {
    await prisma.$disconnect();
  }
}

listGeminiModels();