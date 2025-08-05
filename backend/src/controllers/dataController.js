const fs = require('fs/promises');
const path = require('path');

const BASE_OUTPUT_DIR = path.join(__dirname, '../../', 'data');
const APIFY_CONFIG_PATH = path.join(__dirname, '../config/apify_config.json');

// Mendapatkan daftar file hasil scrape
exports.getFiles = async (req, res, next) => {
    try {
        let targetUser = req.user.username;
        // Jika admin dan ada query username, gunakan itu
        if (req.user.role === 'admin' && req.query.username) {
            targetUser = req.query.username;
        }

        const userDir = path.join(BASE_OUTPUT_DIR, targetUser);
        await fs.mkdir(userDir, { recursive: true });
        const files = await fs.readdir(userDir);
        res.json(files.filter(f => f.endsWith('.json')).sort().reverse());
    } catch (error) {
        if (error.code === 'ENOENT') {
            // Jika direktori tidak ada, kembalikan array kosong
            return res.json([]);
        }
        next(error);
    }
};

// Endpoint ini ada untuk kompatibilitas dengan frontend, tetapi logika utama
// ada di sisi klien. Bisa digunakan untuk validasi di masa depan.
exports.loadFile = (req, res) => {
    res.status(200).json({ message: 'File selection acknowledged by server.' });
};

// Menghapus file JSON
exports.deleteFile = async (req, res, next) => {
    try {
        const { filename } = req.body;
        if (!filename || filename.includes('..')) {
            return res.status(400).json({ message: 'Nama file tidak valid.' });
        }
        const filePath = path.join(BASE_OUTPUT_DIR, req.user.username, filename);
        await fs.unlink(filePath);
        res.status(200).json({ message: `File ${filename} berhasil dihapus.` });
    } catch (error) {
        if (error.code === 'ENOENT') {
            return res.status(404).json({ message: 'File tidak ditemukan.' });
        }
        next(error);
    }
};

// Mendapatkan item dari file JSON yang dipilih
exports.getItems = async (req, res, next) => {
    try {
        const { filename, username } = req.query;
        let targetUser = req.user.username;

        if (req.user.role === 'admin' && username) {
            targetUser = username;
        }

        if (!filename || filename.includes('..')) {
            return res.status(400).json({ message: 'Nama file tidak valid.' });
        }
        const filePath = path.join(BASE_OUTPUT_DIR, targetUser, filename);
        const data = await fs.readFile(filePath, 'utf-8');
        res.json(JSON.parse(data));
    } catch (error) {
        if (error.code === 'ENOENT') {
            return res.status(404).json({ message: 'File tidak ditemukan.' });
        }
        next(error);
    }
};

// Mendapatkan daftar aktor yang tersedia untuk scraping
exports.getAvailableActors = async (req, res, next) => {
    try {
        const data = await fs.readFile(APIFY_CONFIG_PATH, 'utf-8');
        const config = JSON.parse(data);
        // Hanya kembalikan info yang relevan untuk dropdown
        const actors = (config.actors || []).map(actor => ({
            id: actor.id,
            name: actor.name,
        }));
        res.json(actors);
    } catch (error) {
        if (error.code === 'ENOENT') {
            return res.json([]); // File konfigurasi belum ada
        }
        next(error);
    }
};