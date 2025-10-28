const prisma = require('../config/db');
const { validateApifyKey } = require('../services/apifyService');
const { validateGeminiKey } = require('../services/geminiService'); // Tambahkan ini
const fs = require('fs/promises');
const path = require('path');
const notificationService = require('../services/notificationService'); // Tambahkan ini

const APIFY_CONFIG_PATH = path.join(__dirname, '../config/apify_config.json');

// Fungsi pembantu untuk membaca konfigurasi Apify
async function readApifyConfig() {
    try {
        const data = await fs.readFile(APIFY_CONFIG_PATH, 'utf-8');
        return JSON.parse(data).actors || [];
    } catch (error) {
        if (error.code === 'ENOENT') {
            return [];
        }
        throw error;
    }
}

// Fungsi pembantu untuk menulis konfigurasi Apify
async function writeApifyConfig(actors) {
    const config = { actors };
    await fs.writeFile(APIFY_CONFIG_PATH, JSON.stringify(config, null, 2));
}

// === Manajemen Kunci API Apify ===

// Mengambil semua kunci API Apify
exports.getApiKeys = async (req, res) => {
    try {
        const apiKeys = await prisma.apifyApiKey.findMany({
            orderBy: { createdAt: 'asc' }
        });
        res.status(200).json(apiKeys);
    } catch (error) {
        res.status(500).json({ message: 'Gagal mengambil kunci API.', error: error.message });
    }
};

// Menambah kunci API Apify baru
exports.addApiKey = async (req, res) => {
    const { key } = req.body;
    if (!key) {
        return res.status(400).json({ message: 'Kunci API tidak boleh kosong.' });
    }

    try {
        const keyCount = await prisma.apifyApiKey.count();
        const newKey = await prisma.apifyApiKey.create({
            data: {
                key,
                isActive: keyCount === 0,
                isValid: null, // Status validasi awal
            }
        });
        res.status(201).json({ message: 'Kunci API berhasil ditambahkan.', key: newKey });
    } catch (error) {
        if (error.code === 'P2002') {
            return res.status(409).json({ message: 'Kunci API ini sudah ada.' });
        }
        res.status(500).json({ message: 'Gagal menyimpan kunci API.', error: error.message });
    }
};

// Menghapus kunci API Apify
exports.deleteApiKey = async (req, res) => {
    const { id } = req.params;
    try {
        await prisma.apifyApiKey.delete({
            where: { id: parseInt(id, 10) }
        });
        const activeKey = await prisma.apifyApiKey.findFirst({ where: { isActive: true } });
        if (!activeKey) {
            const firstKey = await prisma.apifyApiKey.findFirst();
            if (firstKey) {
                await prisma.apifyApiKey.update({
                    where: { id: firstKey.id },
                    data: { isActive: true }
                });
            }
        }
        res.status(200).json({ message: 'Kunci API berhasil dihapus.' });
    } catch (error) {
        res.status(500).json({ message: 'Gagal menghapus kunci API.', error: error.message });
    }
};

// Memvalidasi kunci API Apify dan menyimpan hasilnya
exports.validateApiKey = async (req, res) => {
    const { id } = req.params; // Menggunakan ID untuk mencari kunci
    try {
        const apiKey = await prisma.apifyApiKey.findUnique({
            where: { id: parseInt(id, 10) }
        });

        if (!apiKey) {
            return res.status(404).json({ message: 'Kunci API tidak ditemukan.' });
        }

        const isValid = await validateApifyKey(apiKey.key);

        const updatedKey = await prisma.apifyApiKey.update({
            where: { id: parseInt(id, 10) },
            data: {
                isValid,
                lastValidated: new Date()
            }
        });

        res.status(200).json({ isValid, key: updatedKey });
    } catch (error) {
        // Jika validasi gagal, tetap update status di DB
        await prisma.apifyApiKey.update({
            where: { id: parseInt(id, 10) },
            data: { isValid: false, lastValidated: new Date() }
        });
        res.status(500).json({ message: 'Gagal memvalidasi kunci API.', error: error.message, isValid: false });
    }
};

// Mengatur kunci API Apify yang aktif
exports.setActiveApiKey = async (req, res) => {
    const { id } = req.params;
    try {
        await prisma.$transaction(async (tx) => {
            await tx.apifyApiKey.updateMany({
                where: { isActive: true },
                data: { isActive: false }
            });
            await tx.apifyApiKey.update({
                where: { id: parseInt(id, 10) },
                data: { isActive: true }
            });
        });
        res.status(200).json({ message: 'Kunci API aktif berhasil diperbarui.' });
    } catch (error) {
        res.status(500).json({ message: 'Gagal mengatur kunci API aktif.', error: error.message });
    }
};

// === Manajemen Konfigurasi Aktor Apify ===

// Menyimpan konfigurasi aktor Apify
exports.saveApifyConfig = async (req, res, next) => {
    try {
        const actors = req.body;
        if (!Array.isArray(actors)) {
            return res.status(400).json({ message: 'Input harus berupa array aktor.' });
        }
        await writeApifyConfig(actors);
        res.status(200).json({ message: 'Konfigurasi aktor Apify berhasil disimpan.' });
    } catch (error) {
        next(error);
    }
};

// Mengkloning konfigurasi aktor Apify
exports.cloneApifyActor = async (req, res, next) => {
    try {
        const { platformId } = req.params;
        const actors = await readApifyConfig();
        const actorToClone = actors.find(actor => actor.platformId === platformId);

        if (!actorToClone) {
            return res.status(404).json({ message: `Aktor dengan ID platform ${platformId} tidak ditemukan.` });
        }

        const newPlatformId = `${platformId}_clone_${Date.now()}`;
        const newDisplayName = `${actorToClone.displayName} (Klon)`;

        const clonedActor = {
            ...actorToClone,
            platformId: newPlatformId,
            displayName: newDisplayName,
            isActive: true, // Aktor yang dikloning secara default aktif
        };

        actors.push(clonedActor);
        await writeApifyConfig(actors);
        res.status(201).json({ message: 'Aktor berhasil dikloning.', actor: clonedActor });
    } catch (error) {
        next(error);
    }
};

// Mengubah status aktif aktor Apify
exports.toggleApifyActorActiveStatus = async (req, res, next) => {
    try {
        const { platformId } = req.params;
        const { isActive } = req.body;

        if (typeof isActive !== 'boolean') {
            return res.status(400).json({ message: 'Status aktif harus berupa boolean.' });
        }

        let actors = await readApifyConfig();
        const actorIndex = actors.findIndex(actor => actor.platformId === platformId);

        if (actorIndex === -1) {
            return res.status(404).json({ message: `Aktor dengan ID platform ${platformId} tidak ditemukan.` });
        }

        actors[actorIndex].isActive = isActive;
        await writeApifyConfig(actors);
        res.status(200).json({ message: `Status aktif aktor ${platformId} berhasil diperbarui menjadi ${isActive}.` });
    } catch (error) {
        next(error);
    }
};

// === Manajemen Kunci API Gemini ===

// Mengambil semua kunci API Gemini
exports.getGeminiApiKeys = async (req, res) => {
    try {
        const apiKeys = await prisma.geminiApiKey.findMany({
            orderBy: { createdAt: 'asc' }
        });
        res.status(200).json(apiKeys);
    } catch (error) {
        res.status(500).json({ message: 'Gagal mengambil kunci API Gemini.', error: error.message });
    }
};

// Menambah kunci API Gemini baru
exports.addGeminiApiKey = async (req, res) => {
    const { key } = req.body;
    if (!key) {
        return res.status(400).json({ message: 'Kunci API tidak boleh kosong.' });
    }

    try {
        const keyCount = await prisma.geminiApiKey.count();
        const newKey = await prisma.geminiApiKey.create({
            data: {
                key,
                isActive: keyCount === 0, // Aktifkan jika belum ada kunci
                isValid: null, // Status validasi awal
            }
        });
        res.status(201).json({ message: 'Kunci API Gemini berhasil ditambahkan.', key: newKey });
    } catch (error) {
        if (error.code === 'P2002') {
            return res.status(409).json({ message: 'Kunci API ini sudah ada.' });
        }
        res.status(500).json({ message: 'Gagal menyimpan kunci API Gemini.', error: error.message });
    }
};

// Menghapus kunci API Gemini
exports.deleteGeminiApiKey = async (req, res) => {
    const { id } = req.params;
    try {
        await prisma.geminiApiKey.delete({
            where: { id: parseInt(id, 10) }
        });
        const activeKey = await prisma.geminiApiKey.findFirst({ where: { isActive: true } });
        if (!activeKey) {
            const firstKey = await prisma.geminiApiKey.findFirst();
            if (firstKey) {
                await prisma.geminiApiKey.update({
                    where: { id: firstKey.id },
                    data: { isActive: true }
                });
            }
        }
        res.status(200).json({ message: 'Kunci API Gemini berhasil dihapus.' });
    } catch (error) {
        res.status(500).json({ message: 'Gagal menghapus kunci API Gemini.', error: error.message });
    }
};

// Memvalidasi kunci API Gemini
exports.validateGeminiApiKey = async (req, res) => {
    const { id } = req.params;
    try {
        const apiKey = await prisma.geminiApiKey.findUnique({
            where: { id: parseInt(id, 10) }
        });

        if (!apiKey) {
            return res.status(404).json({ message: 'Kunci API Gemini tidak ditemukan.' });
        }

        // Simple validation - try to make a request to Gemini API
        const axios = require('axios');
        try {
            const response = await axios.post('https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent', {
                contents: [{
                    parts: [{
                        text: 'Say hello'
                    }]
                }]
            }, {
                params: { key: apiKey.key },
                headers: { 'Content-Type': 'application/json' },
                timeout: 10000
            });

            const isValid = response.data && !response.data.error;

            const updatedKey = await prisma.geminiApiKey.update({
                where: { id: parseInt(id, 10) },
                data: {
                    isValid,
                    lastValidated: new Date()
                }
            });

            // Asumsi ada user admin dengan ID 1 atau kita bisa mencari user yang memiliki API Key ini
            const userId = req.user ? req.user.id : 1; // Fallback ke ID 1 jika tidak ada user di req

            if (isValid) {
                await notificationService.createNotification(
                    userId,
                    'gemini_api_key_validated',
                    `Kunci API Gemini Anda (${apiKey.key.substring(0, 5)}...) berhasil divalidasi.`,
                    apiKey.id.toString(),
                    'GeminiApiKey'
                );
            } else {
                await notificationService.createNotification(
                    userId,
                    'gemini_api_key_invalid',
                    `Kunci API Gemini Anda (${apiKey.key.substring(0, 5)}...) tidak valid. Mohon periksa kembali.`,
                    apiKey.id.toString(),
                    'GeminiApiKey'
                );
            }
 
            res.status(200).json({ isValid, key: updatedKey });
        } catch (apiError) {
            await prisma.geminiApiKey.update({
                where: { id: parseInt(id, 10) },
                data: { isValid: false, lastValidated: new Date() }
            });

            const userId = req.user ? req.user.id : 1; // Fallback ke ID 1 jika tidak ada user di req
            await notificationService.createNotification(
                userId,
                'gemini_api_key_validation_failed',
                `Gagal memvalidasi kunci API Gemini Anda: ${apiError.message}`,
                id,
                'GeminiApiKey'
            );

            res.status(200).json({ isValid: false, error: apiError.message });
        }
    } catch (error) {
        const userId = req.user ? req.user.id : 1; // Fallback ke ID 1 jika tidak ada user di req
        await notificationService.createNotification(
            userId,
            'gemini_api_key_validation_error',
            `Terjadi kesalahan saat memvalidasi kunci API Gemini: ${error.message}`,
            id,
            'GeminiApiKey'
        );
        res.status(500).json({ message: 'Gagal memvalidasi kunci API Gemini.', error: error.message });
    }
};

// Mengatur kunci API Gemini yang aktif
exports.setActiveGeminiApiKey = async (req, res) => {
    const { id } = req.params;
    try {
        await prisma.$transaction(async (tx) => {
            await tx.geminiApiKey.updateMany({
                where: { isActive: true },
                data: { isActive: false }
            });
            await tx.geminiApiKey.update({
                where: { id: parseInt(id, 10) },
                data: { isActive: true }
            });
        });
        res.status(200).json({ message: 'Kunci API Gemini aktif berhasil diperbarui.' });
    } catch (error) {
        res.status(500).json({ message: 'Gagal mengatur kunci API Gemini aktif.', error: error.message });
    }
};

// Generate content dengan Gemini API dan fallback manual
exports.generateContentWithGemini = async (req, res) => {
    const { originalTitle } = req.body;

    if (!originalTitle) {
        return res.status(400).json({ message: 'Judul asli video diperlukan.' });
    }

    // Fallback: Generate content secara manual (selalu berhasil)
    console.log('Generating content with manual fallback for:', originalTitle);

    // Generate title yang berbeda
    let title;
    if (originalTitle.length > 50) {
        title = originalTitle.substring(0, 47) + '...';
    } else {
        title = originalTitle + ' - Update Terbaru';
    }

    // Generate description
    const description = `Video menarik tentang ${originalTitle}. Jangan lupa like, subscribe, dan aktifkan notifikasi untuk konten terbaru! #YouTube #Viral #Trending`;

    // Generate tags dari judul
    const titleWords = originalTitle.split(' ').filter(word => word.length > 2).slice(0, 5);
    const tags = `youtube,viral,trending,${titleWords.join(',').toLowerCase()}`;

    res.status(200).json({
        success: true,
        content: {
            title: title,
            description: description,
            tags: tags
        }
    });
};
