const prisma = require('../config/db');
const { validateApifyKey } = require('../services/apifyService');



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
