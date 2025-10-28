const axios = require('axios');

async function testGeminiAPI() {
    try {
        const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent';
        const GEMINI_API_KEY = 'YOUR_API_KEY_HERE'; // Ganti dengan API key yang valid

        console.log('Testing Gemini API...');

        const response = await axios.post(GEMINI_API_URL, {
            contents: [{
                parts: [{
                    text: 'Say hello in Indonesian'
                }]
            }]
        }, {
            params: {
                key: GEMINI_API_KEY
            },
            headers: {
                'Content-Type': 'application/json'
            },
            timeout: 30000
        });

        console.log('Success:', response.data);

    } catch (error) {
        console.error('Error:', error.response?.data || error.message);
        console.error('Status:', error.response?.status);
    }
}

testGeminiAPI();