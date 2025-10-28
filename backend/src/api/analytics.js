const express = require('express');
const { PrismaClient } = require('@prisma/client');
const auth = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Get dashboard analytics data
router.get('/dashboard', auth.requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';

    // Total downloads
    const totalDownloads = await prisma.downloadHistory.count({
      where: isAdmin ? {} : { userId }
    });

    // Downloads by platform
    const downloadsByPlatform = await prisma.downloadHistory.groupBy({
      by: ['platform'],
      _count: { platform: true },
      where: isAdmin ? {} : { userId },
      orderBy: { _count: { platform: 'desc' } }
    });

    // Downloads in last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const downloadsLast7Days = await prisma.downloadHistory.count({
      where: {
        createdAt: { gte: sevenDaysAgo },
        ...(isAdmin ? {} : { userId })
      }
    });

    // Downloads in last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const downloadsLast30Days = await prisma.downloadHistory.count({
      where: {
        createdAt: { gte: thirtyDaysAgo },
        ...(isAdmin ? {} : { userId })
      }
    });

    // Daily downloads for last 7 days
    const dailyDownloads = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const startOfDay = new Date(date.setHours(0, 0, 0, 0));
      const endOfDay = new Date(date.setHours(23, 59, 59, 999));

      const count = await prisma.downloadHistory.count({
        where: {
          createdAt: { gte: startOfDay, lte: endOfDay },
          ...(isAdmin ? {} : { userId })
        }
      });

      dailyDownloads.push({
        date: startOfDay.toISOString().split('T')[0],
        downloads: count
      });
    }

    // Success rate from scrape history
    const totalScrapes = await prisma.scrapeHistory.count({
      where: isAdmin ? {} : { userId }
    });

    const successfulScrapes = await prisma.scrapeHistory.count({
      where: {
        status: 'completed',
        ...(isAdmin ? {} : { userId })
      }
    });

    const successRate = totalScrapes > 0 ? (successfulScrapes / totalScrapes) * 100 : 0;

    // Recent downloads
    const recentDownloads = await prisma.downloadHistory.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      where: isAdmin ? {} : { userId },
      include: {
        user: isAdmin ? { select: { username: true } } : false
      }
    });

    // Total users (admin only)
    let totalUsers = 0;
    if (isAdmin) {
      totalUsers = await prisma.user.count();
    }

    // Storage estimation (rough calculation based on filename count)
    // In a real app, you'd calculate actual file sizes
    const storageEstimate = totalDownloads * 50; // Rough estimate: 50MB per download

    res.json({
      totalDownloads,
      downloadsByPlatform: downloadsByPlatform.map(item => ({
        platform: item.platform,
        count: item._count.platform
      })),
      downloadsLast7Days,
      downloadsLast30Days,
      dailyDownloads,
      successRate: Math.round(successRate * 100) / 100,
      recentDownloads: recentDownloads.map(download => ({
        id: download.id,
        platform: download.platform,
        title: download.title,
        createdAt: download.createdAt,
        ...(isAdmin && { username: download.user?.username })
      })),
      totalUsers,
      storageEstimate: `${storageEstimate} MB`
    });

  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({ error: 'Gagal mengambil data analytics' });
  }
});

// Get detailed analytics by date range
router.get('/detailed', auth.requireAuth, async (req, res) => {
  try {
    const { startDate, endDate, platform } = req.query;
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';

    const whereClause = {
      ...(isAdmin ? {} : { userId }),
      ...(startDate && endDate ? {
        createdAt: {
          gte: new Date(startDate),
          lte: new Date(endDate)
        }
      } : {}),
      ...(platform ? { platform } : {})
    };

    const downloads = await prisma.downloadHistory.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      include: {
        user: isAdmin ? { select: { username: true } } : false
      }
    });

    const summary = {
      total: downloads.length,
      byPlatform: {},
      byDate: {}
    };

    downloads.forEach(download => {
      // Group by platform
      if (!summary.byPlatform[download.platform]) {
        summary.byPlatform[download.platform] = 0;
      }
      summary.byPlatform[download.platform]++;

      // Group by date
      const date = download.createdAt.toISOString().split('T')[0];
      if (!summary.byDate[date]) {
        summary.byDate[date] = 0;
      }
      summary.byDate[date]++;
    });

    res.json({
      summary,
      downloads: downloads.map(d => ({
        id: d.id,
        platform: d.platform,
        title: d.title,
        createdAt: d.createdAt,
        ...(isAdmin && { username: d.user?.username })
      }))
    });

  } catch (error) {
    console.error('Error fetching detailed analytics:', error);
    res.status(500).json({ error: 'Gagal mengambil data analytics detail' });
  }
});

module.exports = router;