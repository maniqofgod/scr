const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const { requireAuth } = require('../middleware/auth');
const adminController = require('../controllers/adminController');
const CodeGenerator = require('../services/codeGenerator');

const router = express.Router();
const APIFY_CONFIG_PATH = path.join(__dirname, '../config/apify_config.json');

// Middleware untuk memastikan hanya pengguna terotentikasi yang bisa mengakses
// Rute untuk MENYIMPAN Konfigurasi Aktor Apify (untuk admin)
router.post('/apify-config', adminController.saveApifyConfig);
router.use(requireAuth);

// Rute untuk MENDAPATKAN Konfigurasi Aktor Apify
router.get('/apify-config', async (req, res, next) => {
    try {
        const data = await fs.readFile(APIFY_CONFIG_PATH, 'utf-8');
        let config;
        try {
            config = JSON.parse(data);
        } catch (parseError) {
            console.error('Error parsing apify_config.json:', parseError);
            return res.status(200).json([]); // Kirim array kosong jika JSON tidak valid
        }
        res.status(200).json(config.actors || []);
    } catch (error) {
        // Jika file tidak ada, kirim array kosong agar frontend tidak rusak
        if (error.code === 'ENOENT') {
            return res.status(200).json([]);
        }
        next(error);
    }
});
// Rute untuk MENDAPATKAN Konfigurasi Aktor Apify yang aktif (untuk scraper)
router.get('/apify-config/active', async (req, res, next) => {
    try {
        const data = await fs.readFile(APIFY_CONFIG_PATH, 'utf-8');
        let config;
        try {
            config = JSON.parse(data);
        } catch (parseError) {
            console.error('Error parsing apify_config.json:', parseError);
            return res.status(200).json([]);
        }
        res.status(200).json(config.actors.filter(actor => actor.isActive) || []);
    } catch (error) {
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
// Rute untuk mengkloning konfigurasi aktor Apify
router.post('/apify-config/clone/:platformId', adminController.cloneApifyActor);

// Rute untuk mengubah status aktif aktor Apify
router.put('/apify-config/toggle-active/:platformId', adminController.toggleApifyActorActiveStatus);

// Rute untuk menghasilkan kode otomatis dari konfigurasi aktor
router.post('/generate-code', async (req, res, next) => {
    try {
        const actorConfig = req.body;
        if (!actorConfig || !actorConfig.platformId) {
            return res.status(400).json({
                success: false,
                message: 'Konfigurasi aktor tidak valid. Pastikan platformId tersedia.'
            });
        }

        const generator = new CodeGenerator();
        const generatedCode = await generator.generateCode(actorConfig);

        res.status(200).json({
            success: true,
            message: 'Kode berhasil dihasilkan',
            data: {
                actorConfig: actorConfig,
                generatedCode: generatedCode
            }
        });
    } catch (error) {
        console.error('Gagal menghasilkan kode:', error);
        next(error);
    }
});

module.exports = router;