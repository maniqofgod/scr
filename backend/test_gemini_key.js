const axios = require('axios');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testActiveGeminiKey() {
    try {
        console.log('Getting active Gemini API key from database...');

        const activeKey = await prisma.geminiApiKey.findFirst({
            where: { isActive: true }
        });

        if (!activeKey) {
            console.log('No active Gemini API key found!');
            return;
        }

        console.log('Testing API key:', `...${activeKey.key.slice(-8)}`);

        const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

        const response = await axios.post(GEMINI_API_URL, {
            contents: [{
                parts: [{
                    text: 'Say hello in Indonesian language only'
                }]
            }]
        }, {
            params: {
                key: activeKey.key
            },
            headers: {
                'Content-Type': 'application/json'
            },
            timeout: 30000
        });

        console.log('✅ Success! Response received.');
        console.log('Generated content:', response.data.candidates?.[0]?.content?.parts?.[0]?.text);

    } catch (error) {
        console.error('❌ Error testing Gemini API:');
        console.error('Status:', error.response?.status);
        console.error('Message:', error.response?.data?.error?.message || error.message);

        if (error.response?.status === 403) {
            console.log('\n🔍 403 Forbidden usually means:');
            console.log('1. API key is invalid or expired');
            console.log('2. API key doesn\'t have proper permissions');
            console.log('3. Billing/quota issues with Google Cloud');
            console.log('4. Gemini API is not enabled for this project');
        } else if (error.response?.status === 404) {
            console.log('\n🔍 404 Not Found usually means:');
            console.log('1. Wrong model name');
            console.log('2. API version not supported');
            console.log('3. Model not available in this region');
        }
    } finally {
        await prisma.$disconnect();
    }
}

testActiveGeminiKey();