const axios = require('axios');

const baseURL = 'http://localhost:3055';

async function createTestProfile() {
  try {
    console.log('Creating test Facebook profile...');

    // First, let's try to login to get a JWT token
    console.log('Attempting to login...');
    const loginResponse = await axios.post(`${baseURL}/api/auth/login`, {
      username: 'admin',
      password: 'admin123'
    });

    console.log('Login successful');
    const token = loginResponse.data.token;

    // Now create the Facebook profile
    console.log('Creating Facebook profile...');
    const response = await axios.post(`${baseURL}/api/facebook/profiles`, {
      name: 'Test Facebook Page',
      pageId: '123456789',
      accessToken: 'test_token_12345'
    }, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('✅ Test profile created successfully!');
    console.log('Profile:', response.data.profile);

  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);

    // If login fails, try creating profile without auth (temporary bypass for testing)
    if (error.response?.status === 401 || error.response?.status === 404) {
      console.log('Login failed, trying to create profile directly...');

      try {
        const response = await axios.post(`${baseURL}/api/facebook/profiles`, {
          name: 'Test Facebook Page',
          pageId: '123456789',
          accessToken: 'test_token_12345'
        });

        console.log('✅ Test profile created without auth!');
        console.log('Profile:', response.data.profile);

      } catch (directError) {
        console.error('❌ Direct creation also failed:', directError.response?.data || directError.message);
      }
    }
  }
}

createTestProfile();