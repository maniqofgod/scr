const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Helper function to get user download path
const getUserDownloadPath = (userId) => {
  return path.join(__dirname, '../../data/downloads', userId.toString());
};

// Helper function to format file size
const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// Get list of downloaded files
router.get('/', auth.requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { platform, sortBy = 'date', order = 'desc', limit = 50 } = req.query;

    // Build where clause
    const whereClause = { userId };
    if (platform && platform !== 'all') {
      whereClause.platform = platform;
    }

    // Build order clause
    let orderBy = { createdAt: 'desc' };
    if (sortBy === 'title') {
      orderBy = { title: order === 'asc' ? 'asc' : 'desc' };
    } else if (sortBy === 'platform') {
      orderBy = { platform: order === 'asc' ? 'asc' : 'desc' };
    } else {
      orderBy = { createdAt: order === 'asc' ? 'asc' : 'desc' };
    }

    const downloads = await prisma.downloadHistory.findMany({
      where: whereClause,
      orderBy,
      take: parseInt(limit),
      select: {
        id: true,
        platform: true,
        title: true,
        filename: true,
        createdAt: true,
      }
    });

    // Add file existence and size info
    const userDownloadPath = getUserDownloadPath(userId);
    const filesWithInfo = await Promise.all(
      downloads.map(async (download) => {
        const filePath = path.join(userDownloadPath, download.filename);
        let fileExists = false;
        let fileSize = 0;

        try {
          const stats = await fs.stat(filePath);
          fileExists = true;
          fileSize = stats.size;
        } catch (error) {
          fileExists = false;
        }

        return {
          ...download,
          fileExists,
          fileSize,
          formattedSize: formatFileSize(fileSize),
          downloadUrl: `/api/files/download/${download.id}`
        };
      })
    );

    // Get platform statistics
    const platformStats = await prisma.downloadHistory.groupBy({
      by: ['platform'],
      _count: { platform: true },
      where: { userId }
    });

    const stats = {
      totalFiles: downloads.length,
      totalSize: filesWithInfo.reduce((sum, file) => sum + file.fileSize, 0),
      platforms: platformStats.map(stat => ({
        platform: stat.platform,
        count: stat._count.platform
      }))
    };

    res.json({
      files: filesWithInfo,
      stats
    });

  } catch (error) {
    console.error('Error fetching files:', error);
    res.status(500).json({ error: 'Gagal mengambil daftar file' });
  }
});

// Download specific file
router.get('/download/:id', auth.requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const fileId = parseInt(req.params.id);

    const download = await prisma.downloadHistory.findFirst({
      where: {
        id: fileId,
        userId
      }
    });

    if (!download) {
      return res.status(404).json({ error: 'File tidak ditemukan' });
    }

    const userDownloadPath = getUserDownloadPath(userId);
    const filePath = path.join(userDownloadPath, download.filename);

    try {
      await fs.access(filePath);
      res.download(filePath, download.filename);
    } catch (error) {
      res.status(404).json({ error: 'File tidak tersedia di server' });
    }

  } catch (error) {
    console.error('Error downloading file:', error);
    res.status(500).json({ error: 'Gagal mengunduh file' });
  }
});

// Delete file
router.delete('/:id', auth.requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const fileId = parseInt(req.params.id);

    const download = await prisma.downloadHistory.findFirst({
      where: {
        id: fileId,
        userId
      }
    });

    if (!download) {
      return res.status(404).json({ error: 'File tidak ditemukan' });
    }

    const userDownloadPath = getUserDownloadPath(userId);
    const filePath = path.join(userDownloadPath, download.filename);

    // Try to delete physical file
    try {
      await fs.unlink(filePath);
    } catch (error) {
      console.log('Physical file not found or already deleted:', filePath);
    }

    // Delete from database
    await prisma.downloadHistory.delete({
      where: { id: fileId }
    });

    res.json({ message: 'File berhasil dihapus' });

  } catch (error) {
    console.error('Error deleting file:', error);
    res.status(500).json({ error: 'Gagal menghapus file' });
  }
});

// Get file statistics
router.get('/stats', auth.requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get storage statistics
    const downloads = await prisma.downloadHistory.findMany({
      where: { userId },
      select: {
        filename: true,
        platform: true,
        createdAt: true
      }
    });

    const userDownloadPath = getUserDownloadPath(userId);
    let totalSize = 0;
    let fileCount = 0;
    let missingFiles = 0;

    for (const download of downloads) {
      try {
        const filePath = path.join(userDownloadPath, download.filename);
        const stats = await fs.stat(filePath);
        totalSize += stats.size;
        fileCount++;
      } catch (error) {
        missingFiles++;
      }
    }

    // Get platform breakdown
    const platformBreakdown = await prisma.downloadHistory.groupBy({
      by: ['platform'],
      _count: { platform: true },
      where: { userId }
    });

    // Get daily activity (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const dailyActivity = await prisma.downloadHistory.findMany({
      where: {
        userId,
        createdAt: { gte: thirtyDaysAgo }
      },
      select: {
        createdAt: true
      }
    });

    const activityByDay = {};
    dailyActivity.forEach(download => {
      const date = download.createdAt.toISOString().split('T')[0];
      activityByDay[date] = (activityByDay[date] || 0) + 1;
    });

    res.json({
      totalSize,
      formattedTotalSize: formatFileSize(totalSize),
      fileCount,
      missingFiles,
      platformBreakdown: platformBreakdown.map(pb => ({
        platform: pb.platform,
        count: pb._count.platform
      })),
      activityByDay
    });

  } catch (error) {
    console.error('Error getting file stats:', error);
    res.status(500).json({ error: 'Gagal mengambil statistik file' });
  }
});

// Clean up missing files from database
router.post('/cleanup', auth.requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;

    const downloads = await prisma.downloadHistory.findMany({
      where: { userId },
      select: {
        id: true,
        filename: true
      }
    });

    const userDownloadPath = getUserDownloadPath(userId);
    let deletedCount = 0;

    for (const download of downloads) {
      try {
        const filePath = path.join(userDownloadPath, download.filename);
        await fs.access(filePath);
      } catch (error) {
        // File doesn't exist, remove from database
        await prisma.downloadHistory.delete({
          where: { id: download.id }
        });
        deletedCount++;
      }
    }

    res.json({
      message: `Berhasil membersihkan ${deletedCount} entri file yang hilang`
    });

  } catch (error) {
    console.error('Error cleaning up files:', error);
    res.status(500).json({ error: 'Gagal membersihkan file' });
  }
});

module.exports = router;