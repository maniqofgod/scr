const axios = require('axios');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testOfficialGeminiAPI() {
    try {
        const activeKey = await prisma.geminiApiKey.findFirst({
            where: { isActive: true }
        });

        if (!activeKey) {
            console.log('❌ No active Gemini API key found!');
            return;
        }

        console.log('🔑 Testing API key:', `...${activeKey.key.slice(-8)}`);

        // According to Google AI documentation, use this format:
        const response = await axios.post('https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent', {
            contents: [{
                parts: [{
                    text: "Say hello in Indonesian"
                }]
            }],
            generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 100
            }
        }, {
            params: {
                key: activeKey.key
            },
            headers: {
                'Content-Type': 'application/json'
            },
            timeout: 30000
        });

        console.log('✅ SUCCESS! Gemini API is working.');
        console.log('📝 Response:', response.data.candidates[0].content.parts[0].text);

    } catch (error) {
        console.error('❌ ERROR:', error.response?.status, error.response?.data?.error?.message);

        if (error.response?.status === 400) {
            console.log('🔍 400 Bad Request - Check request format');
        } else if (error.response?.status === 403) {
            console.log('🔍 403 Forbidden - Check API key permissions');
        } else if (error.response?.status === 404) {
            console.log('🔍 404 Not Found - Check model name and API version');
        }
    } finally {
        await prisma.$disconnect();
    }
}

testOfficialGeminiAPI();