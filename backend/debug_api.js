const axios = require('axios');

async function testApiEndpoints() {
    console.log('🧪 Testing API endpoints...\n');

    // Test backend is running
    try {
        const response = await axios.get('http://localhost:3055/api');
        console.log('✅ Backend is running');
    } catch (error) {
        console.log('❌ Backend not accessible:', error.code);
        return;
    }

    // Test admin endpoints (will likely fail without auth)
    console.log('\n🔐 Testing admin endpoints (may fail without auth):');
    try {
        const geminiKeys = await axios.get('http://localhost:3055/api/admin/gemini-keys');
        console.log('✅ Gemini keys endpoint accessible');
        console.log('Keys:', geminiKeys.data.length);
    } catch (error) {
        console.log('❌ Gemini keys endpoint failed:', error.response?.status, error.response?.statusText);
    }

    // Test Facebook generate content endpoint (may fail without auth)
    console.log('\n📘 Testing Facebook generate content:');
    try {
        const generateResponse = await axios.post('http://localhost:3055/api/facebook/generate-content', {
            type: 'title',
            originalTitle: 'Test Video',
            originalDescription: 'Test Description'
        });
        console.log('✅ Facebook generate content works');
    } catch (error) {
        console.log('❌ Facebook generate content failed:', error.response?.status, error.response?.statusText);
        if (error.response?.status === 401) {
            console.log('   → User not authenticated');
        } else if (error.response?.status === 500) {
            console.log('   → Server error (check Gemini API key)');
        }
    }
}

testApiEndpoints();