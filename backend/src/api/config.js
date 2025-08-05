const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const APIFY_CONFIG_PATH = path.join(__dirname, '../config/apify_config.json');

// Middleware untuk memastikan hanya pengguna terotentikasi yang bisa mengakses
router.use(requireAuth);

// Rute untuk MENDAPATKAN Konfigurasi Aktor Apify
router.get('/apify-config', async (req, res, next) => {
    try {
        const data = await fs.readFile(APIFY_CONFIG_PATH, 'utf-8');
        const config = JSON.parse(data);
        res.status(200).json(config.actors || []);
    } catch (error) {
        // Jika file tidak ada, kirim array kosong agar frontend tidak rusak
        if (error.code === 'ENOENT') {
            return res.status(200).json([]);
        }
        next(error);
    }
});

module.exports = router;