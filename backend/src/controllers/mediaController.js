const fs = require('fs/promises');
const fsSync = require('fs');
const path = require('path');
const prisma = require('../config/db');
const ytdlpService = require('../services/ytdlpService');

/**
 * Mengambil nilai dari objek bersarang menggunakan path string (misal: 'a.b.c').
 * @param {object} dataDict - Objek sumber.
 * @param {string} keyPath - Path kunci.
 * @returns {*} Nilai yang ditemukan atau null.
 */
function getNestedValue(dataDict, keyPath) {
    if (!keyPath) return null;
    return keyPath.split('.').reduce((acc, key) => {
        return (acc && typeof acc === 'object' && key in acc) ? acc[key] : null;
    }, dataDict);
}

async function getApifyConfig() {
    try {
        const data = await fs.readFile(path.join(__dirname, '../config/apify_config.json'), 'utf-8');
        return JSON.parse(data).actors || [];
    } catch (error) {
        console.error('Gagal membaca konfigurasi apify:', error);
        return [];
    }
}

async function getActorConfigByPlatform(platformId) {
    const actors = await getApifyConfig();
    return actors.find(actor => actor.platformId === platformId);
}

async function getItemContent(itemId, filename, username, req) {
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

    const filePath = path.join(__dirname, '../../', 'data', targetUser, filename);

    try {
        const data = await fs.readFile(filePath, 'utf-8');
        const content = JSON.parse(data);

        const item = content.find(i => String(i.id) === String(itemId));
        if (!item) {
            throw Object.assign(new Error(`Item dengan ID ${itemId} tidak ditemukan di file ${filename}.`), { status: 404 });
        }

        // Set platform based on filename
        if (filename.includes('Youtube')) {
            item.platform = 'Youtubesearch';
        } else if (filename.includes('Instagram')) {
            item.platform = 'Instagramsearch';
        } else if (filename.includes('TikTok') || filename.includes('Douyin')) {
            item.platform = 'TikToksearch';
        } else {
            item.platform = 'unknown';
        }

        let itemUrl = item.url;

        // Get actor configuration for URL processing
        const actorConfig = await getActorConfigByPlatform(item.platform);
        if (actorConfig?.platformSpecific) {
            const platformSpecific = actorConfig.platformSpecific;

            // Check if we need to use alternative URL fields
            if (platformSpecific.urlMapping && platformSpecific.urlMapping.length > 0) {
                for (const urlField of platformSpecific.urlMapping) {
                    const altUrl = getNestedValue(item.raw || item, urlField);
                    if (altUrl && altUrl !== itemUrl) {
                        itemUrl = altUrl;
                        console.log(`Menggunakan URL alternatif dari ${urlField}: ${itemUrl}`);
                        break;
                    }
                }
            }
        }

        if (!itemUrl) {
            throw Object.assign(new Error(`URL untuk item dengan ID ${itemId} tidak ditemukan.`), { status: 404 });
        }

        // Perbarui item.url dengan itemUrl yang benar sebelum mengembalikannya
        item.url = itemUrl;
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
            // Cache data tersedia, kembalikan data tanpa filesize
            const { filesize, ...cacheDataWithoutFilesize } = cachedData;
            return res.json(cacheDataWithoutFilesize);
        }

        // Gunakan URL yang diberikan langsung
        const processedUrl = videoUrl;

        console.log(`Mengambil info dari ytdlp untuk URL: ${processedUrl} dengan kualitas: ${quality}`);
        const info = await ytdlpService.getVideoInfo(processedUrl, quality);

        if (!info) {
             throw new Error('Gagal mendapatkan informasi video dari yt-dlp.');
        }

        const height = info.height || null;
        const width = info.width || null;

        const newMetaData = await prisma.videoMetadata.create({
            data: {
                url: videoUrl,
                quality: quality,

            },
        });

        const relevantInfo = {
            ...newMetaData,
        };
        // Tambahkan height dan width ke relevantInfo


        res.json(relevantInfo);

    } catch (error) {
        console.error('Error di controller getVideoInfo:', error.message);
        res.status(error.status || 500).json({ message: error.message });
    }
};

exports.downloadVideo = async (req, res, next) => {
    try {
        const { itemId } = req.params;
        const { filename, username, quality } = req.query;
        const item = await getItemContent(itemId, filename, username, req); // getItemContent now returns item with correct URL
        console.log(`Memulai download untuk URL: ${item.url} dengan kualitas: ${quality}`);

        // Skip MP3 downloads
        if (item.url && item.url.includes('.mp3')) {
            return res.status(400).json({ message: 'MP3 files are not supported for download.' });
        }

        // Get actor configuration for download format
        const actorConfig = await getActorConfigByPlatform(item.platform);
        let formatToUse = quality || 'best';

        // Use platform-specific download settings if available
        if (actorConfig?.downloadOptions) {
            // Could add platform-specific download logic here in the future
            console.log(`Download menggunakan konfigurasi aktor: ${actorConfig.displayName}`);
        }

        filePath = await ytdlpService.downloadVideo(item.url, formatToUse);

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
                // Tambahkan height dan width ke riwayat unduhan jika tersedia
                height: item.height || null,
                width: item.width || null,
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
        res.status(500).json({ message: 'Gagal mengunduh ulang file.' });
    }
};

exports.previewVideo = async (req, res, next) => {
    let filePath;
    try {
        const { itemId } = req.params;
        const { filename, username } = req.query;
        const item = await getItemContent(itemId, filename, username, req); // getItemContent now returns item with correct URL
        console.log(`Memulai unduhan untuk preview: ${item.url}`);

        // Get actor configuration for this platform
        const actorConfig = await getActorConfigByPlatform(item.platform);
        const previewSpecific = actorConfig?.previewSpecific || {};

        // Default preview format
        let previewFormat = 'bestvideo[height<=720]+bestaudio/best';

        // Use platform-specific preview format if configured
        if (previewSpecific.format) {
            previewFormat = previewSpecific.format;
            console.log(`Menggunakan format preview khusus: ${previewFormat}`);
        } else {
            console.log(`Menggunakan format preview default: ${previewFormat}`);
        }

        // Log platform-specific preview format usage
        console.log(`Preview ${item.platform} menggunakan format: ${previewFormat}`);

        filePath = await ytdlpService.downloadVideo(item.url, previewFormat);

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

exports.previewVideoWithEffect = async (req, res, next) => {
    let filePath;
    let processedFilePath;
    let originalVideoPath;
    try {
        // Check if we have form data or query params
        let effect, videoPath, videoUrl, sourceType;

        if (req.method === 'POST' && req.body) {
            // Handle form data (multipart/form-data)
            effect = req.body.effect;
            videoPath = req.file?.path; // For uploaded files
            videoUrl = req.body.videoUrl;
            sourceType = req.body.sourceType;
        } else {
            // Handle query params (for backward compatibility)
            const query = req.query;
            effect = query.effect;
            videoPath = query.videoPath;
            videoUrl = query.videoUrl;
            sourceType = query.sourceType;
        }

        console.log('Preview effect request:', { effect, videoPath, videoUrl, sourceType });

        if (!effect) {
            return res.status(400).json({ message: 'Parameter effect diperlukan.' });
        }

        if (effect === 'none') {
            return res.status(400).json({ message: 'Efek tidak boleh none untuk preview.' });
        }

        // Determine video source
        if (videoPath) {
            // Direct file upload
            originalVideoPath = videoPath;
        } else if (videoUrl) {
            // Download from URL first
            console.log(`Downloading video from URL for preview: ${videoUrl}`);
            originalVideoPath = await ytdlpService.downloadVideo(videoUrl, 'bestvideo[height<=720]+bestaudio/best');
            console.log('✅ Video downloaded for preview');
        } else {
            return res.status(400).json({ message: 'Video source diperlukan (videoPath atau videoUrl).' });
        }

        // Check if video file exists
        if (!fsSync.existsSync(originalVideoPath)) {
            return res.status(404).json({ message: 'File video tidak ditemukan.' });
        }

        console.log(`Memulai preview efek video: ${effect} untuk file: ${originalVideoPath}`);

        // Import videoProcessor
        const { applyVideoEffect } = require('../services/videoProcessor');

        // Create temporary output path for preview
        const tempOutputPath = path.join(path.dirname(originalVideoPath), `preview_${effect}_${Date.now()}.mp4`);

        // Apply video effect
        processedFilePath = await applyVideoEffect(originalVideoPath, effect, tempOutputPath);
        console.log('✅ Efek video berhasil diterapkan untuk preview');

        // Stream the processed video
        const stat = fsSync.statSync(processedFilePath);
        const fileSize = stat.size;
        const range = req.headers.range;

        if (range) {
            const parts = range.replace(/bytes=/, "").split("-");
            const start = parseInt(parts[0], 10);
            const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
            const chunksize = (end - start) + 1;
            const file = fsSync.createReadStream(processedFilePath, { start, end });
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
            fsSync.createReadStream(processedFilePath).pipe(res);
        }

        res.on('finish', () => {
            // Clean up temporary files
            if (processedFilePath && fsSync.existsSync(processedFilePath)) {
                fsSync.unlinkSync(processedFilePath);
            }
            // Clean up downloaded video if it was downloaded from URL
            if (videoUrl && originalVideoPath && fsSync.existsSync(originalVideoPath)) {
                ytdlpService.cleanupFile(originalVideoPath);
            }
        });

    } catch (error) {
        console.error('Error di controller previewVideoWithEffect:', error.message);
        if (processedFilePath && fsSync.existsSync(processedFilePath)) {
            fsSync.unlinkSync(processedFilePath);
        }
        if (videoUrl && originalVideoPath && fsSync.existsSync(originalVideoPath)) {
            ytdlpService.cleanupFile(originalVideoPath);
        }
        res.status(error.status || 500).json({ message: error.message });
    }
};

exports.getDownloadHistory = async (req, res, next) => {
    try {
        const {
            platform,
            startDate,
            endDate,
            search,
            sortBy = 'createdAt',
            order = 'desc',
            limit = 50,
            offset = 0
        } = req.query;

        // Build where clause
        const whereClause = {
            userId: req.user.id
        };

        // Platform filter
        if (platform && platform !== 'all') {
            whereClause.platform = platform;
        }

        // Date range filter
        if (startDate || endDate) {
            whereClause.createdAt = {};
            if (startDate) {
                whereClause.createdAt.gte = new Date(startDate);
            }
            if (endDate) {
                whereClause.createdAt.lte = new Date(endDate);
            }
        }

        // Search filter
        if (search) {
            whereClause.OR = [
                { title: { contains: search, mode: 'insensitive' } },
                { author: { contains: search, mode: 'insensitive' } },
                { url: { contains: search, mode: 'insensitive' } }
            ];
        }

        // Build order clause
        let orderByClause = {};
        switch (sortBy) {
            case 'title':
                orderByClause = { title: order === 'asc' ? 'asc' : 'desc' };
                break;
            case 'platform':
                orderByClause = { platform: order === 'asc' ? 'asc' : 'desc' };
                break;
            case 'author':
                orderByClause = { author: order === 'asc' ? 'asc' : 'desc' };
                break;
            default:
                orderByClause = { createdAt: order === 'asc' ? 'asc' : 'desc' };
        }

        // Get total count for pagination
        const totalCount = await prisma.downloadHistory.count({ where: whereClause });

        // Get filtered results
        const history = await prisma.downloadHistory.findMany({
            where: whereClause,
            orderBy: orderByClause,
            take: parseInt(limit),
            skip: parseInt(offset)
        });

        // Get platform statistics
        const platformStats = await prisma.downloadHistory.groupBy({
            by: ['platform'],
            _count: { platform: true },
            where: { userId: req.user.id }
        });

        res.json({
            history,
            pagination: {
                total: totalCount,
                limit: parseInt(limit),
                offset: parseInt(offset),
                hasMore: parseInt(offset) + parseInt(limit) < totalCount
            },
            stats: {
                platformBreakdown: platformStats.map(stat => ({
                    platform: stat.platform,
                    count: stat._count.platform
                }))
            }
        });
    } catch (error) {
        console.error('Error di controller getDownloadHistory:', error.message);
        res.status(500).json({ message: 'Gagal mengambil riwayat unduhan.' });
    }
};

exports.getAllDownloadHistory = async (req, res, next) => {
    try {
        const {
            userId,
            platform,
            startDate,
            endDate,
            search,
            sortBy = 'createdAt',
            order = 'desc',
            limit = 50,
            offset = 0
        } = req.query;

        // Build where clause
        const whereClause = {};

        // User filter (for admin)
        if (userId) {
            whereClause.userId = parseInt(userId, 10);
        }

        // Platform filter
        if (platform && platform !== 'all') {
            whereClause.platform = platform;
        }

        // Date range filter
        if (startDate || endDate) {
            whereClause.createdAt = {};
            if (startDate) {
                whereClause.createdAt.gte = new Date(startDate);
            }
            if (endDate) {
                whereClause.createdAt.lte = new Date(endDate);
            }
        }

        // Search filter
        if (search) {
            whereClause.OR = [
                { title: { contains: search, mode: 'insensitive' } },
                { author: { contains: search, mode: 'insensitive' } },
                { url: { contains: search, mode: 'insensitive' } }
            ];
        }

        // Build order clause
        let orderByClause = {};
        switch (sortBy) {
            case 'title':
                orderByClause = { title: order === 'asc' ? 'asc' : 'desc' };
                break;
            case 'platform':
                orderByClause = { platform: order === 'asc' ? 'asc' : 'desc' };
                break;
            case 'author':
                orderByClause = { author: order === 'asc' ? 'asc' : 'desc' };
                break;
            case 'username':
                orderByClause = { user: { username: order === 'asc' ? 'asc' : 'desc' } };
                break;
            default:
                orderByClause = { createdAt: order === 'asc' ? 'asc' : 'desc' };
        }

        // Get total count for pagination
        const totalCount = await prisma.downloadHistory.count({ where: whereClause });

        // Get filtered results
        const history = await prisma.downloadHistory.findMany({
            where: whereClause,
            include: {
                user: {
                    select: {
                        username: true,
                    },
                },
            },
            orderBy: orderByClause,
            take: parseInt(limit),
            skip: parseInt(offset)
        });

        // Get platform statistics
        const platformStats = await prisma.downloadHistory.groupBy({
            by: ['platform'],
            _count: { platform: true }
        });

        // Get user statistics
        const userStats = await prisma.downloadHistory.groupBy({
            by: ['userId'],
            _count: { userId: true }
        });

        // Get user details separately
        const userDetails = await prisma.user.findMany({
            where: {
                id: { in: userStats.map(stat => stat.userId).filter(id => id !== null) }
            },
            select: {
                id: true,
                username: true
            }
        });

        res.json({
            history,
            pagination: {
                total: totalCount,
                limit: parseInt(limit),
                offset: parseInt(offset),
                hasMore: parseInt(offset) + parseInt(limit) < totalCount
            },
            stats: {
                platformBreakdown: platformStats.map(stat => ({
                    platform: stat.platform,
                    count: stat._count.platform
                })),
                userBreakdown: userStats.map(stat => {
                    const userDetail = userDetails.find(user => user.id === stat.userId);
                    return {
                        userId: stat.userId,
                        username: userDetail?.username || 'Unknown',
                        count: stat._count.userId
                    };
                })
            }
        });
    } catch (error) {
        console.error('Error di controller getAllDownloadHistory:', error.message);
        res.status(500).json({ message: 'Gagal mengambil semua riwayat unduhan.' });
    }
};

exports.deleteDownloadHistory = async (req, res, next) => {
    try {
        const { id } = req.params;
        const historyId = parseInt(id, 10);

        if (isNaN(historyId)) {
            return res.status(400).json({ message: 'ID riwayat tidak valid.' });
        }

        // Cari riwayat terlebih dahulu untuk verifikasi kepemilikan
        const historyItem = await prisma.downloadHistory.findUnique({
            where: { id: historyId }
        });

        if (!historyItem) {
            return res.status(404).json({ message: 'Riwayat unduhan tidak ditemukan.' });
        }

        // Otorisasi: Pastikan pengguna adalah pemilik atau admin
        if (req.user.role !== 'admin' && historyItem.userId !== req.user.id) {
            return res.status(403).json({ message: 'Akses ditolak. Anda tidak memiliki izin untuk menghapus riwayat ini.' });
        }

        // Hapus riwayat
        await prisma.downloadHistory.delete({
            where: { id: historyId }
        });

        console.log(`Riwayat unduhan dengan ID ${historyId} berhasil dihapus oleh user ${req.user.username}`);
        res.json({ message: 'Riwayat unduhan berhasil dihapus.' });

    } catch (error) {
        console.error('Error di controller deleteDownloadHistory:', error.message);
        res.status(500).json({ message: 'Gagal menghapus riwayat unduhan.' });
    }
};

exports.deleteAllDownloadHistory = async (req, res, next) => {
    try {
        console.log(`[deleteAllDownloadHistory] User attempting to delete all history:`, {
            userId: req.user.id,
            username: req.user.username,
            role: req.user.role
        });

        // Otorisasi: Hanya admin yang bisa menghapus semua riwayat
        if (req.user.role !== 'admin') {
            console.log(`[deleteAllDownloadHistory] Access denied: User ${req.user.username} is not admin`);
            return res.status(403).json({ message: 'Akses ditolak. Hanya admin yang dapat menghapus semua riwayat.' });
        }

        // Hitung total riwayat sebelum dihapus
        const totalCount = await prisma.downloadHistory.count();
        console.log(`[deleteAllDownloadHistory] Found ${totalCount} history items to delete`);

        if (totalCount === 0) {
            console.log(`[deleteAllDownloadHistory] No history items to delete`);
            return res.json({ message: 'Tidak ada riwayat unduhan untuk dihapus.' });
        }

        // Hapus semua riwayat
        console.log(`[deleteAllDownloadHistory] Starting bulk delete operation...`);
        const deleteResult = await prisma.downloadHistory.deleteMany({});
        console.log(`[deleteAllDownloadHistory] Delete operation result:`, deleteResult);

        console.log(`Semua riwayat unduhan (${totalCount} items) berhasil dihapus oleh admin ${req.user.username}`);
        res.json({
            message: `Semua riwayat unduhan berhasil dihapus.`,
            deletedCount: totalCount
        });

    } catch (error) {
        console.error('Error di controller deleteAllDownloadHistory:', error);
        console.error('Error stack:', error.stack);
        res.status(500).json({
            message: 'Gagal menghapus semua riwayat unduhan.',
            error: error.message
        });
    }
};
