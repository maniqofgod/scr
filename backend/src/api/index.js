const express = require('express');
const authRoutes = require('./auth');
const userRoutes = require('./users');
const adminRoutes = require('./admin');
const scrapeRoutes = require('./scrape');
const dataRoutes = require('./data');
const mediaRoutes = require('./media');
const keyRoutes = require('./keys'); // Impor rute baru
const configRoutes = require('./config');

const router = express.Router();

// Rute publik dan otentikasi
router.use('/auth', authRoutes);

// Rute yang memerlukan hak admin
// Memasang semua rute dari admin.js di bawah /admin
router.use('/admin', adminRoutes); 

// Rute untuk scraping
router.use('/scrape', scrapeRoutes);

// Rute untuk data dan media
router.use('/data', dataRoutes);
router.use('/media', mediaRoutes);

// Rute untuk manajemen kunci API pengguna
router.use('/keys', keyRoutes);
// Rute untuk konfigurasi
router.use('/config', configRoutes);
router.use('/users', userRoutes);

// Rute /admin/users yang lama bisa dihapus jika sudah ditangani di admin.js
// router.use('/admin/users', userRoutes); // Baris ini digantikan oleh router.use('/admin', adminRoutes);

module.exports = router;