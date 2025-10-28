const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const adminController = require('../controllers/adminController');
const clientSecretController = require('../controllers/clientSecretController');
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
router.put('/apify-config/toggle-active/:platformId', async (req, res, next) => {
    try {
        const { platformId } = req.params;
        const { isActive } = req.body;

        const configData = await fs.readFile(APIFY_CONFIG_PATH, 'utf8');
        const config = JSON.parse(configData);

        const updatedActors = config.actors.map(actor =>
            actor.platformId === platformId ? { ...actor, isActive: isActive } : actor
        );

        const newConfig = { actors: updatedActors };
        await fs.writeFile(APIFY_CONFIG_PATH, JSON.stringify(newConfig, null, 2));

        res.status(200).json({ message: `Status aktif aktor ${platformId} berhasil diperbarui.` });
    } catch (error) {
        next(error);
    }
});

router.post('/apify-config/clone/:platformId', async (req, res, next) => {
    try {
        const { platformId } = req.params;

        const configData = await fs.readFile(APIFY_CONFIG_PATH, 'utf8');
        const config = JSON.parse(configData);

        const actorToClone = config.actors.find(actor => actor.platformId === platformId);

        if (!actorToClone) {
            return res.status(404).json({ message: 'Aktor tidak ditemukan.' });
        }

        let newPlatformId = `${platformId}-copy`;
        let counter = 1;
        while (config.actors.some(actor => actor.platformId === newPlatformId)) {
            newPlatformId = `${platformId}-copy-${counter}`;
            counter++;
        }

        const clonedActor = {
            ...actorToClone,
            platformId: newPlatformId,
            displayName: `${actorToClone.displayName} (Copy)`,
            isActive: false, // Kloning aktor harus tidak aktif secara default
            _id: undefined, // Hapus _id jika ada
            __v: undefined, // Hapus __v jika ada
        };

        const updatedActors = [...config.actors, clonedActor];
        const newConfig = { actors: updatedActors };
        await fs.writeFile(APIFY_CONFIG_PATH, JSON.stringify(newConfig, null, 2));

        res.status(201).json({ message: `Aktor ${platformId} berhasil dikloning menjadi ${newPlatformId}.` });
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


// === Rute Manajemen Kunci API Gemini ===
router.get('/gemini-keys', adminController.getGeminiApiKeys);
router.post('/gemini-keys', adminController.addGeminiApiKey);
router.delete('/gemini-keys/:id', adminController.deleteGeminiApiKey);
router.put('/gemini-keys/:id/set-active', adminController.setActiveGeminiApiKey);
router.post('/gemini-keys/:id/validate', adminController.validateGeminiApiKey);
router.post('/generate-content', adminController.generateContentWithGemini);
// === Rute Manajemen Client Secrets ===
router.get('/client-secrets', clientSecretController.getClientSecrets);
router.post('/client-secrets', clientSecretController.createClientSecret);
router.put('/client-secrets/:id', clientSecretController.updateClientSecret);
router.delete('/client-secrets/:id', clientSecretController.deleteClientSecret);

module.exports = router;
module.exports = router;

module.exports = router;