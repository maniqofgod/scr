console.log(' Initializing Express application...');

const express = require('express');
const cors = require('cors');
const passport = require('passport');
const path = require('path');
const cookieParser = require('cookie-parser');

console.log(' Loading API routes...');
const apiRoutes = require('./api');

try {
  require('./config/passport')(passport);
  console.log(' Passport berhasil dikonfigurasi');
} catch (error) {
  console.error(' Warning: Gagal mengkonfigurasi Passport:', error.message);
}

const app = express();

app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://localhost:3066',
    'https://localhost:3066',
    'https://bots.1337.edu.pl'
  ],
  credentials: true,
}));
app.use(cookieParser());
app.use(express.json());

if (typeof passport !== 'undefined') {
  app.use(passport.initialize());
}

app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

app.use('/api', apiRoutes);

app.use((err, req, res, next) => {
  console.error(' Error:', err.message);
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Terjadi kesalahan!'
  });
});

console.log(' Express application initialized successfully');
module.exports = app;
