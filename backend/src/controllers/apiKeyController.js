const prisma = require('../config/db');
const { validateApifyKey } = require('../services/apifyService');
const notificationService = require('../services/notificationService');

// Mengambil semua kunci API milik pengguna yang sedang login
exports.getUserApiKeys = async (req, res) => {
    try {
        if (!req.user || !req.user.id) {
            return res.status(401).json({ message: 'Otentikasi diperlukan.' });
        }
        const apiKeys = await prisma.apifyApiKey.findMany({
            where: { userId: req.user.id },
            orderBy: { createdAt: 'asc' }
        });
        res.status(200).json(apiKeys);
    } catch (error) {
        res.status(500).json({ message: 'Gagal mengambil kunci API.', error: error.message });
    }
};

// Menambah kunci API baru untuk pengguna yang sedang login
exports.addUserApiKey = async (req, res) => {
    const { key } = req.body;
    if (!key) {
        return res.status(400).json({ message: 'Kunci API tidak boleh kosong.' });
    }

    try {
        if (!req.user || !req.user.id) {
            return res.status(401).json({ message: 'Otentikasi diperlukan.' });
        }
        const keyCount = await prisma.apifyApiKey.count({ where: { userId: req.user.id } });
        const newKey = await prisma.apifyApiKey.create({
            data: {
                key,
                userId: req.user.id,
                isActive: keyCount === 0, // Aktifkan jika ini kunci pertama
                isValid: null,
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

// Menghapus kunci API milik pengguna
exports.deleteUserApiKey = async (req, res) => {
    const { id } = req.params;
    try {
        if (!req.user || !req.user.id) {
            return res.status(401).json({ message: 'Otentikasi diperlukan.' });
        }
        const keyToDelete = await prisma.apifyApiKey.findFirst({
            where: { id: parseInt(id, 10), userId: req.user.id }
        });

        if (!keyToDelete) {
            return res.status(404).json({ message: 'Kunci API tidak ditemukan atau Anda tidak punya hak akses.' });
        }

        await prisma.apifyApiKey.delete({ where: { id: keyToDelete.id } });

        // Jika kunci yang dihapus adalah yang aktif, coba atur kunci lain sebagai aktif
        if (keyToDelete.isActive) {
            const nextKey = await prisma.apifyApiKey.findFirst({
                where: { userId: req.user.id },
                orderBy: { createdAt: 'asc' }
            });
            if (nextKey) {
                await prisma.apifyApiKey.update({
                    where: { id: nextKey.id },
                    data: { isActive: true }
                });
            }
        }
        res.status(200).json({ message: 'Kunci API berhasil dihapus.' });
    } catch (error) {
        res.status(500).json({ message: 'Gagal menghapus kunci API.', error: error.message });
    }
};

// Mengatur kunci API aktif untuk pengguna
exports.setActiveUserApiKey = async (req, res) => {
    const { id } = req.params;
    try {
        if (!req.user || !req.user.id) {
            return res.status(401).json({ message: 'Otentikasi diperlukan.' });
        }
        const keyToActivate = await prisma.apifyApiKey.findFirst({
            where: { id: parseInt(id, 10), userId: req.user.id }
        });

        if (!keyToActivate) {
            return res.status(404).json({ message: 'Kunci API tidak ditemukan atau Anda tidak punya hak akses.' });
        }

        await prisma.$transaction(async (tx) => {
            await tx.apifyApiKey.updateMany({
                where: { userId: req.user.id, isActive: true },
                data: { isActive: false }
            });
            await tx.apifyApiKey.update({
                where: { id: keyToActivate.id },
                data: { isActive: true }
            });
        });
        res.status(200).json({ message: 'Kunci API aktif berhasil diperbarui.' });
    } catch (error) {
        res.status(500).json({ message: 'Gagal mengatur kunci API aktif.', error: error.message });
    }
};

// Memvalidasi kunci API milik pengguna
exports.validateUserApiKey = async (req, res) => {
    const { id } = req.params;
    try {
        if (!req.user || !req.user.id) {
            return res.status(401).json({ message: 'Otentikasi diperlukan.' });
        }
        const apiKey = await prisma.apifyApiKey.findFirst({
            where: { id: parseInt(id, 10), userId: req.user.id }
        });

        if (!apiKey) {
            return res.status(404).json({ message: 'Kunci API tidak ditemukan atau Anda tidak punya hak akses.' });
        }

        const isValid = await validateApifyKey(apiKey.key);

        const updatedKey = await prisma.apifyApiKey.update({
            where: { id: apiKey.id },
            data: { isValid, lastValidated: new Date() }
        });

        if (isValid) {
            await notificationService.createNotification(
                req.user.id,
                'api_key_validated',
                `Kunci API Apify Anda (${apiKey.key.substring(0, 5)}...) berhasil divalidasi.`,
                apiKey.id.toString(),
                'ApifyApiKey'
            );
        } else {
            await notificationService.createNotification(
                req.user.id,
                'api_key_invalid',
                `Kunci API Apify Anda (${apiKey.key.substring(0, 5)}...) tidak valid. Mohon periksa kembali.`,
                apiKey.id.toString(),
                'ApifyApiKey'
            );
        }
 
        res.status(200).json({ isValid, key: updatedKey });
    } catch (error) {
        await prisma.apifyApiKey.update({
            where: { id: parseInt(id, 10) },
            data: { isValid: false, lastValidated: new Date() }
        }).catch(() => {});

        await notificationService.createNotification(
            req.user.id,
            'api_key_validation_failed',
            `Gagal memvalidasi kunci API Apify Anda: ${error.message}`,
            id,
            'ApifyApiKey'
        );

        res.status(500).json({ message: 'Gagal memvalidasi kunci API.', error: error.message, isValid: false });
    }
};