const express = require('express');
const cors = require('cors');
const passport = require('passport');
const apiRoutes = require('./api');
require('./config/passport')(passport); // Konfigurasi Passport

// Impor untuk menjalankan worker secara otomatis saat server dimulai
require('./workers/scrapeWorker');

const app = express();

// Middleware
app.use(cors({
    origin: 'http://localhost:3000', // Sesuaikan dengan URL frontend Anda
    credentials: true,
}));
app.use(express.json());
app.use(passport.initialize());

// Rute API
app.use('/api', apiRoutes);

// Penanganan Error
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).send('Terjadi kesalahan!');
});

module.exports = app;