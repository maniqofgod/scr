require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3055,
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN,
  },
  apify: {
    token: process.env.APIFY_TOKEN,
  },
  ytdlp: {
    cookieBrowser: process.env.YTDLP_COOKIE_BROWSER || '', // e.g., 'chrome', 'firefox'
  },
  facebook: {
    appId: process.env.FACEBOOK_APP_ID,
    appSecret: process.env.FACEBOOK_APP_SECRET,
    redirectUri: process.env.FACEBOOK_REDIRECT_URI || `${process.env.BASE_URL || 'https://bots.1337.edu.pl'}/api/facebook/callback`,
  },
  baseUrl: process.env.BASE_URL || 'https://bots.1337.edu.pl',
  // Tambahkan konfigurasi lain di sini jika diperlukan
};