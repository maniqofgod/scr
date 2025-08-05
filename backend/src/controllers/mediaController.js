const fs = require('fs/promises');
const fsSync = require('fs');
const path = require('path');
const prisma = require('../config/db');
const ytdlpService = require('../services/ytdlpService');

const BASE_OUTPUT_DIR = path.join(__dirname, '../../', 'data');

async function getItemContent(req) {
    const { itemId } = req.params;
    const { filename, username } = req.query; // Tambahkan username dari query

    if (!filename || filename.includes('..')) {
        throw Object.assign(new Error('Nama file tidak valid.'), { status: 400 });
    }
    if (!itemId) {
        throw Object.assign(new Error('ID item tidak valid.'), { status: 400 });
    }

    // Tentukan direktori target berdasarkan peran pengguna
    let targetUser = req.user.username;
    if (req.user.role === 'admin' && username) {
        targetUser = username;
    }

    const filePath = path.join(BASE_OUTPUT_DIR, targetUser, filename);
    
    try {
        const data = await fs.readFile(filePath, 'utf-8');
        const content = JSON.parse(data);
        
        const item = content.find(i => String(i.id) === String(itemId)); 
        if (!item) {
            throw Object.assign(new Error(`Item dengan ID ${itemId} tidak ditemukan di file ${filename}.`), { status: 404 });
        }
        if (!item.url) {
            throw Object.assign(new Error(`URL untuk item dengan ID ${itemId} tidak ditemukan.`), { status: 404 });
        }
        return item;
    } catch (error) {
        if (error.code === 'ENOENT') {
            throw Object.assign(new Error(`File tidak ditemukan: ${filename}`), { status: 404 });
        }
        if (error.status) throw error;
        throw Object.assign(new Error(`Gagal memproses file: ${error.message}`), { status: 500 });
    }
}

exports.getVideoInfo = async (req, res, next) => {
    try {
        const { videoUrl, quality = 'best' } = req.query;
        if (!videoUrl) {
            return res.status(400).json({ message: 'Parameter videoUrl diperlukan.' });
        }

        const cachedData = await prisma.videoMetadata.findUnique({
            where: { url_quality: { url: videoUrl, quality } },
        });

        if (cachedData) {
            console.log(`Mengambil info dari cache untuk URL: ${videoUrl}`);
            cachedData.filesize = cachedData.filesize.toString();
            return res.json(cachedData);
        }

        console.log(`Mengambil info dari ytdlp untuk URL: ${videoUrl} dengan kualitas: ${quality}`);
        const info = await ytdlpService.getVideoInfo(videoUrl, quality);
        
        if (!info) {
             throw new Error('Gagal mendapatkan informasi video dari yt-dlp.');
        }

        const filesize = BigInt(info.filesize || info.filesize_approx || 0);

        const newMetaData = await prisma.videoMetadata.create({
            data: {
                url: videoUrl,
                quality: quality,
                filesize: filesize,
            },
        });
        
        const relevantInfo = {
            ...newMetaData,
            filesize: newMetaData.filesize.toString(),
        };

        res.json(relevantInfo);

    } catch (error) {
        console.error('Error di controller getVideoInfo:', error.message);
        res.status(error.status || 500).json({ message: error.message });
    }
};

exports.downloadVideo = async (req, res, next) => {
    try {
        const item = await getItemContent(req);
        const { quality } = req.query;
        console.log(`Memulai download untuk URL: ${item.url} dengan kualitas: ${quality}`);
        
        const formatToUse = item.platform.includes('instagram') ? 'best' : quality;
        const filePath = await ytdlpService.downloadVideo(item.url, formatToUse);
        
        const originalFilename = item.title || item.id || 'video';
        const sanitizedFilename = originalFilename.replace(/[\\?%*:"|<>#]/g, '_').replace(/\s+/g, ' ') + '.mp4';

        await prisma.downloadHistory.create({
            data: {
                platform: item.platform,
                title: item.title,
                url: item.url,
                author: item.author,
                filename: sanitizedFilename,
                userId: req.user.id,
            },
        });
        res.download(filePath, sanitizedFilename, (err) => {
            if (err) {
                console.error('Error saat mengirim file:', err);
            }
            ytdlpService.cleanupFile(filePath);
        });

    } catch (error) {
        console.error('Error di controller downloadVideo:', error.message);
        res.status(error.status || 404).json({ message: error.message });
    }
};

exports.redownloadFromHistory = async (req, res, next) => {
    try {
        const { historyId } = req.params;
        const historyItem = await prisma.downloadHistory.findUnique({
            where: { id: parseInt(historyId, 10) },
        });

        if (!historyItem) {
            return res.status(404).json({ message: 'Riwayat unduhan tidak ditemukan.' });
        }

        // Otorisasi: Pastikan pengguna adalah pemilik atau admin
        if (req.user.role !== 'admin' && historyItem.userId !== req.user.id) {
            return res.status(403).json({ message: 'Akses ditolak.' });
        }

        console.log(`Memulai unduh ulang untuk URL: ${historyItem.url}`);
        
        // Kualitas 'best' digunakan untuk unduh ulang demi kesederhanaan
        const filePath = await ytdlpService.downloadVideo(historyItem.url, 'best');
        
        res.download(filePath, historyItem.filename, (err) => {
            if (err) {
                console.error('Error saat mengirim file:', err);
            }
            ytdlpService.cleanupFile(filePath);
        });

    } catch (error) {
        console.error('Error di controller redownloadFromHistory:', error.message);
        res.status(error.status || 500).json({ message: 'Gagal mengunduh ulang file.' });
    }
};

exports.previewVideo = async (req, res, next) => {
    let filePath;
    try {
        const item = await getItemContent(req);
        console.log(`Memulai unduhan untuk preview: ${item.url}`);

        const compatibleFormat = 'bestvideo[height<=720]+bestaudio/best';
        filePath = await ytdlpService.downloadVideo(item.url, compatibleFormat);
        
        const stat = fsSync.statSync(filePath);
        const fileSize = stat.size;
        const range = req.headers.range;

        if (range) {
            const parts = range.replace(/bytes=/, "").split("-");
            const start = parseInt(parts[0], 10);
            const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
            const chunksize = (end - start) + 1;
            const file = fsSync.createReadStream(filePath, { start, end });
            const head = {
                'Content-Range': `bytes ${start}-${end}/${fileSize}`,
                'Accept-Ranges': 'bytes',
                'Content-Length': chunksize,
                'Content-Type': 'video/mp4',
            };
            res.writeHead(206, head);
            file.pipe(res);
        } else {
            const head = {
                'Content-Length': fileSize,
                'Content-Type': 'video/mp4',
            };
            res.writeHead(200, head);
            fsSync.createReadStream(filePath).pipe(res);
        }
        
        res.on('finish', () => {
            ytdlpService.cleanupFile(filePath);
        });

    } catch (error) {
        console.error('Error di controller previewVideo:', error.message);
        if (filePath) {
            ytdlpService.cleanupFile(filePath);
        }
        res.status(error.status || 404).json({ message: error.message });
    }
};
exports.getDownloadHistory = async (req, res, next) => {
    try {
        const history = await prisma.downloadHistory.findMany({
            where: {
                userId: req.user.id,
            },
            orderBy: {
                createdAt: 'desc',
            },
        });
        res.json(history);
    } catch (error) {
        console.error('Error di controller getDownloadHistory:', error.message);
        res.status(500).json({ message: 'Gagal mengambil riwayat unduhan.' });
    }
};

exports.getAllDownloadHistory = async (req, res, next) => {
    try {
        const { userId } = req.query;
        const whereClause = {};

        if (userId) {
            whereClause.userId = parseInt(userId, 10);
        }

        const history = await prisma.downloadHistory.findMany({
            where: whereClause,
            include: {
                user: {
                    select: {
                        username: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        });
        res.json(history);
    } catch (error) {
        console.error('Error di controller getAllDownloadHistory:', error.message);
        res.status(500).json({ message: 'Gagal mengambil semua riwayat unduhan.' });
    }
};
