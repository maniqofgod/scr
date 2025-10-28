const axios = require('axios');

const validateGeminiKey = async (apiKey) => {
    try {
        const response = await axios.post('https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent', {
            contents: [{
                parts: [{
                    text: 'Say hello'
                }]
            }]
        }, {
            params: { key: apiKey },
            headers: { 'Content-Type': 'application/json' },
            timeout: 10000
        });

        return response.data && !response.data.error;
    } catch (error) {
        console.error('Gemini API key validation failed:', error.message);
        return false;
    }
};

module.exports = {
    validateGeminiKey,
};