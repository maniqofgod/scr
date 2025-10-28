const axios = require('axios');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testGemini25Flash() {
    try {
        const activeKey = await prisma.geminiApiKey.findFirst({
            where: { isActive: true }
        });

        if (!activeKey) {
            console.log('❌ No active Gemini API key found!');
            return;
        }

        console.log('🔑 Testing API key:', `...${activeKey.key.slice(-8)}`);
        console.log('🤖 Testing model: gemini-2.5-flash');

        const response = await axios.post('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', {
            contents: [{
                parts: [{
                    text: "Say hello in Indonesian language"
                }]
            }],
            generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 100
            }
        }, {
            params: { key: activeKey.key },
            headers: { 'Content-Type': 'application/json' },
            timeout: 30000
        });

        console.log('✅ SUCCESS! Gemini 2.5 Flash is working.');
        console.log('📝 Response:', response.data.candidates[0].content.parts[0].text.trim());

    } catch (error) {
        console.error('❌ ERROR:', error.response?.status, error.response?.data?.error?.message);
    } finally {
        await prisma.$disconnect();
    }
}

testGemini25Flash();