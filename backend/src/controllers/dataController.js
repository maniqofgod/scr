const fs = require('fs/promises');
const path = require('path');

const BASE_OUTPUT_DIR = path.join(__dirname, '../../', 'data');
const APIFY_CONFIG_PATH = path.join(__dirname, '../config/apify_config.json');

// Mendapatkan daftar file hasil scrape
exports.getFiles = async (req, res, next) => {
    try {
        // Jika ada query all=true, kembalikan semua file dari semua user
        if (req.query.all === 'true') {
            const allFiles = [];
            const users = await fs.readdir(BASE_OUTPUT_DIR);

            for (const user of users) {
                const userDir = path.join(BASE_OUTPUT_DIR, user);
                const stat = await fs.stat(userDir);

                if (stat.isDirectory()) {
                    try {
                        const files = await fs.readdir(userDir);
                        const jsonFiles = files.filter(f => f.endsWith('.json'));

                        // Tambahkan prefix username ke nama file
                        jsonFiles.forEach(file => {
                            allFiles.push(`${user}/${file}`);
                        });
                    } catch (userError) {
                        console.warn(`Error reading user directory ${user}:`, userError.message);
                    }
                }
            }

            
            return res.json(allFiles.sort().reverse());
        }

        // Default behavior: hanya file user sendiri
        let targetUser = req.user.username;
        if (req.user.role === 'admin' && req.query.username) {
            targetUser = req.query.username;
        }

        const userDir = path.join(BASE_OUTPUT_DIR, targetUser);
        await fs.mkdir(userDir, { recursive: true });
        const files = await fs.readdir(userDir);
        res.json(files.filter(f => f.endsWith('.json')).sort().reverse());
    } catch (error) {
        if (error.code === 'ENOENT') {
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
        const { filename } = req.query;

        if (!filename || filename.includes('..')) {
            return res.status(400).json({ message: 'Nama file tidak valid.' });
        }

        // Parse filename yang berformat user/filename
        let filePath;
        if (filename.includes('/')) {
            // Format: username/filename
            const [targetUser, actualFilename] = filename.split('/', 2);
            filePath = path.join(BASE_OUTPUT_DIR, targetUser, actualFilename);
        } else {
            // Fallback untuk format lama
            filePath = path.join(BASE_OUTPUT_DIR, req.user.username, filename);
        }

        const data = await fs.readFile(filePath, 'utf-8');
        res.json(JSON.parse(data));
    } catch (error) {
        if (error.code === 'ENOENT') {
            return res.status(404).json({ message: 'File tidak ditemukan.' });
        }
        next(error);
    }
};

// Mendapatkan semua hasil scraper YouTube untuk dropdown
exports.getYouTubeScraperResults = async (req, res, next) => {
    try {
        let targetUser = req.user.username;
        // Jika admin dan ada query username, gunakan itu
        if (req.user.role === 'admin' && req.query.username) {
            targetUser = req.query.username;
        }

        const userDir = path.join(BASE_OUTPUT_DIR, targetUser);
        await fs.mkdir(userDir, { recursive: true });
        const files = await fs.readdir(userDir);

        // Filter hanya file YouTube search results
        const youtubeFiles = files.filter(f =>
            f.endsWith('.json') && f.toLowerCase().includes('youtubesearch')
        );

        const allResults = {};

        // Baca semua file YouTube search results
        for (const filename of youtubeFiles) {
            try {
                const filePath = path.join(userDir, filename);
                const data = await fs.readFile(filePath, 'utf-8');
                const items = JSON.parse(data);

                // Filter hanya item yang memiliki title dan bukan "Tanpa Judul"
                const validItems = items.filter(item =>
                    item.title &&
                    item.title !== 'Tanpa Judul' &&
                    item.title.trim() !== '' &&
                    item.id // Pastikan ada ID video
                );

                validItems.forEach(item => {
                    // Gunakan ID sebagai key untuk menghindari duplikasi
                    allResults[item.id] = {
                        id: item.id,
                        title: item.title,
                        author: item.author,
                        url: item.url,
                        thumbnail: item.thumbnail,
                        duration: item.duration,
                        playCount: item.play_count,
                        likeCount: item.like_count,
                        filename: filename
                    };
                });
            } catch (fileError) {
                console.warn(`Error reading file ${filename}:`, fileError.message);
                // Lanjutkan ke file berikutnya
            }
        }

        // Convert to array dan sort berdasarkan play count (descending)
        const results = Object.values(allResults).sort((a, b) => (b.playCount || 0) - (a.playCount || 0));

        res.json(results);
    } catch (error) {
        console.error('Error getting YouTube scraper results:', error);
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