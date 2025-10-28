const axios = require('axios');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testGeminiModels() {
    const activeKey = await prisma.geminiApiKey.findFirst({
        where: { isActive: true }
    });

    if (!activeKey) {
        console.log('No active Gemini API key found!');
        return;
    }

    const models = [
        'gemini-pro',
        'gemini-1.0-pro',
        'gemini-1.5-pro',
        'gemini-1.5-flash'
    ];

    const versions = ['v1', 'v1beta'];

    for (const version of versions) {
        for (const model of models) {
            try {
                console.log(`\n🧪 Testing ${model} with ${version}...`);

                const GEMINI_API_URL = `https://generativelanguage.googleapis.com/${version}/models/${model}:generateContent`;

                const response = await axios.post(GEMINI_API_URL, {
                    contents: [{
                        parts: [{
                            text: 'Hello'
                        }]
                    }]
                }, {
                    params: { key: activeKey.key },
                    headers: { 'Content-Type': 'application/json' },
                    timeout: 10000
                });

                console.log(`✅ ${model} with ${version} works!`);
                console.log('Response:', response.data.candidates?.[0]?.content?.parts?.[0]?.text?.substring(0, 50) + '...');
                return { model, version, url: GEMINI_API_URL };

            } catch (error) {
                console.log(`❌ ${model} with ${version} failed:`, error.response?.status, error.response?.data?.error?.message?.substring(0, 100));
            }
        }
    }

    console.log('\n❌ No working model combination found. The API key might be invalid.');
    await prisma.$disconnect();
}

testGeminiModels().then(result => {
    if (result) {
        console.log('\n🎉 Working configuration:', result);
    }
    prisma.$disconnect();
}).catch(console.error);