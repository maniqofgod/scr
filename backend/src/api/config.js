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

const COOKIE_FILE_PATH = path.join(__dirname, '../config/cookies.json');

// Rute untuk MENYIMPAN file cookie
router.post('/cookies', async (req, res, next) => {
    try {
        const cookies = req.body;
        // Validasi sederhana untuk memastikan formatnya adalah objek
        if (typeof cookies !== 'object' || cookies === null) {
            return res.status(400).json({ message: 'Input harus berupa objek JSON.' });
        }
        await fs.writeFile(COOKIE_FILE_PATH, JSON.stringify(cookies, null, 2));
        res.status(200).json({ message: 'File cookie berhasil disimpan.' });
    } catch (error) {
        next(error);
    }
});

// Rute untuk MENDAPATKAN file cookie
router.get('/cookies', async (req, res, next) => {
    try {
        const data = await fs.readFile(COOKIE_FILE_PATH, 'utf-8');
        res.status(200).json(JSON.parse(data));
    } catch (error) {
        if (error.code === 'ENOENT') {
            return res.status(200).json({}); // Kirim objek kosong jika tidak ada
        }
        next(error);
    }
});

module.exports = router;