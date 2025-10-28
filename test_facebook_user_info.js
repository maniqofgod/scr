const axios = require('axios');

// Test script untuk endpoint /facebook/user-info
async function testFacebookUserInfo() {
    try {
        console.log('Testing Facebook user-info endpoint...');

        // Simulasi cookies Facebook (dalam format yang biasa digunakan)
        const testCookies = 'c_user=123456789; xs=abcd1234; fr=xyz';

        // URL backend (sesuaikan dengan port yang digunakan)
        const baseURL = 'http://localhost:3055'; // Ganti dengan port yang benar jika berbeda

        const response = await axios.post(`${baseURL}/api/facebook/user-info`, {
            cookies: testCookies
        }, {
            headers: {
                'Authorization': 'Bearer YOUR_JWT_TOKEN_HERE', // Ganti dengan token JWT yang valid
                'Content-Type': 'application/json'
            }
        });

        console.log('Response:', response.data);

        if (response.data.success) {
            console.log('✅ Test berhasil!');
            console.log('User Info:', response.data.user);
        } else {
            console.log('❌ Test gagal:', response.data.message);
        }

    } catch (error) {
        console.error('❌ Error during test:', error.response?.data || error.message);

        if (error.response?.status === 401) {
            console.log('💡 Tip: Pastikan Anda login terlebih dahulu untuk mendapatkan JWT token yang valid');
        }
    }
}

// Jalankan test
testFacebookUserInfo();