require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3033,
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
  // Tambahkan konfigurasi lain di sini jika diperlukan
};