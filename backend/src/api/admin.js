const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const adminController = require('../controllers/adminController');
const userRoutes = require('./users');

const router = express.Router();
const APIFY_CONFIG_PATH = path.join(__dirname, '../config/apify_config.json');

// Middleware untuk memastikan hanya admin yang bisa mengakses
router.use(requireAuth, requireAdmin);

// === Rute Manajemen Pengguna ===
router.use('/users', userRoutes);

// === Rute Konfigurasi Aktor Apify (HANYA UNTUK MENYIMPAN) ===
router.post('/apify-config', async (req, res, next) => {
    try {
        const newActors = req.body;
        if (!Array.isArray(newActors)) {
            return res.status(400).json({ message: 'Input harus berupa array.' });
        }
        const newConfig = { actors: newActors };
        await fs.writeFile(APIFY_CONFIG_PATH, JSON.stringify(newConfig, null, 2));
        res.status(200).json({ message: 'Konfigurasi Apify berhasil disimpan.' });
    } catch (error) {
        next(error);
    }
});


router.get('/apify-actors', async (req, res, next) => {
    try {
        const { getAvailableActors } = require('../services/apifyService');
        const actors = await getAvailableActors();
        res.json(actors);
    } catch (error) {
        next(error);
    }
});


// === Rute Manajemen Kunci API Apify ===
router.get('/apify-keys', adminController.getApiKeys);
router.post('/apify-keys', adminController.addApiKey);
router.delete('/apify-keys/:id', adminController.deleteApiKey);
router.put('/apify-keys/:id/set-active', adminController.setActiveApiKey);
router.post('/apify-keys/:id/validate', adminController.validateApiKey);


module.exports = router;