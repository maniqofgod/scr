const axios = require('axios');

// Test script untuk membuat profil Facebook test
async function createTestFacebookProfile() {
    try {
        console.log('Creating test Facebook profile...');

        // URL backend
        const baseURL = 'http://localhost:3055';

        const response = await axios.post(`${baseURL}/api/facebook/profiles`, {
            name: 'Test Facebook Page',
            pageId: '123456789',
            accessToken: 'test_token_12345'
        }, {
            headers: {
                'Authorization': 'Bearer YOUR_JWT_TOKEN_HERE', // Ganti dengan token JWT yang valid
                'Content-Type': 'application/json'
            }
        });

        console.log('✅ Test profile created:', response.data);
        console.log('Profile ID:', response.data.profile.id);

    } catch (error) {
        console.error('❌ Error creating test profile:', error.response?.data || error.message);

        if (error.response?.status === 401) {
            console.log('💡 Authentication required. Make sure you are logged in and have a valid JWT token.');
        } else if (error.response?.status === 500) {
            console.log('💡 Server error. Check backend logs for details.');
        }
    }
}

// Jalankan test
createTestFacebookProfile();