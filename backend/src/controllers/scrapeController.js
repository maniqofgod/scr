const { scrapeQueue } = require('../config/queue');
const { PrismaClient } = require('@prisma/client');
const path = require('path');
const fs = require('fs/promises');

const prisma = new PrismaClient();
const BASE_OUTPUT_DIR = path.join(__dirname, '../../', 'data');
const APIFY_CONFIG_PATH = path.join(__dirname, '../config/apify_config.json');

// Fungsi baru untuk mendapatkan konfigurasi scraper
exports.getScraperConfig = async (req, res, next) => {
  try {
    const data = await fs.readFile(APIFY_CONFIG_PATH, 'utf-8');
    const config = JSON.parse(data);
    res.json(config.actors.filter(actor => actor.isActive) || []);
  } catch (error) {
    if (error.code === 'ENOENT') {
      return res.json([]);
    }
    next(error);
  }
};

exports.startScraping = async (req, res, next) => {
  try {
    const { actorId, input, platformInfo } = req.body;
    console.log(`[ScrapeController] Menerima permintaan scraping:`, JSON.stringify(req.body, null, 2));
    if (!actorId || !input || !platformInfo) {
      return res.status(400).json({ message: 'actorId, input, dan platformInfo diperlukan.' });
    }
    const job = await scrapeQueue.add('scrape-actor', { 
      actorId, 
      input, 
      platformInfo,
      username: req.user.username 
    });
    res.status(202).json({
      message: 'Tugas scraping berhasil ditambahkan ke antrian.',
      taskId: job.id,
    });
  } catch (error) {
    next(error);
  }
};

exports.getTaskStatus = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const job = await scrapeQueue.getJob(taskId);

    if (!job) {
      return res.status(404).json({ message: 'Tugas tidak ditemukan di antrian aktif.' });
    }

    const state = await job.getState();
    const progress = job.progress;
    const logs = (job && typeof job.getLogs === 'function') ? await job.getLogs(0, 100) : { logs: [] };
    const result = job.returnvalue;

    res.json({
      id: job.id,
      state,
      progress,
      data: job.data,
      result,
      logs: logs.logs,
    });
  } catch (error) {
    next(error);
  }
};

exports.cancelTask = async (req, res, next) => {
    try {
        const { taskId } = req.params;
        const job = await scrapeQueue.getJob(taskId);
        if (!job) {
            return res.status(404).json({ message: 'Tugas tidak ditemukan.' });
        }
        const state = await job.getState();
        if (state === 'active' || state === 'waiting') {
            if (state === 'active' && job.data.runId) {
                require('../services/apifyService').cancelScrape(job.data.runId)
                    .catch(err => console.error(`Gagal membatalkan Apify run ${job.data.runId}:`, err));
            }
            await job.remove();
            return res.status(200).json({ message: 'Tugas berhasil dibatalkan.' });
        } else {
            return res.status(400).json({ message: `Tidak dapat membatalkan tugas dengan status: ${state}` });
        }
    } catch (error) {
        next(error);
    }
};

exports.getHistory = async (req, res, next) => {
  try {
    const history = await prisma.scrapeHistory.findMany({
      where: { 
        userId: req.user.id,
        status: 'completed'
      },
      orderBy: {
        completedAt: 'desc'
      },
    });
    res.json(history);
  } catch (error) {
    next(error);
  }
};

// Fungsi baru untuk mendapatkan konten file JSON
exports.getFileContent = async (req, res, next) => {
  try {
    const { filename } = req.params;
    const username = req.user.username;

    if (!filename || filename.includes('..')) {
      return res.status(400).json({ message: 'Nama file tidak valid.' });
    }

    const filePath = path.join(BASE_OUTPUT_DIR, username, filename);
    
    const data = await fs.readFile(filePath, 'utf-8');
    res.json(JSON.parse(data));
  } catch (error) {
    if (error.code === 'ENOENT') {
        return res.status(404).json({ message: 'File tidak ditemukan.' });
    }
    console.error("Gagal membaca file:", error);
    next(error);
  }
};
exports.deleteHistory = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const userId = req.user.id;

    const result = await prisma.scrapeHistory.deleteMany({
      where: {
        jobId: jobId,
        userId: userId,
      },
    });

    if (result.count === 0) {
      // Ini bisa berarti entri tidak ada, atau pengguna tidak cocok.
      // Untuk keamanan, kita tidak memberikan detail spesifik.
      return res.status(404).json({ message: 'Riwayat tidak ditemukan atau Anda tidak berwenang.' });
    }

    res.status(200).json({ message: 'Riwayat berhasil dihapus.' });
  } catch (error) {
    next(error);
  }
};
exports.getActiveTasks = async (req, res, next) => {
  try {
    const jobs = await scrapeQueue.getJobs(['active', 'waiting', 'delayed']);

    // Filter jobs for the current user
    const userJobs = jobs.filter(job => job.data.username === req.user.username);

    // Map to a format that the frontend can use
    const tasks = await Promise.all(userJobs.map(async (job) => {
      const state = await job.getState();
      return {
        id: job.id,
        state: state,
        progress: job.progress,
        logs: [], // Logs are not stored long-term, so this will be empty on reload
        data: job.data,
        isPolling: false, // Ensure polling starts on reload
      };
    }));

    res.json(tasks);
  } catch (error) {
    next(error);
  }
};

// Fungsi baru untuk mendapatkan videolist sesuai mapping
exports.getVideoList = async (req, res, next) => {
  try {
    const { filename, actorId } = req.query;
    const username = req.user.username;

    if (!filename || !actorId || filename.includes('..')) {
      return res.status(400).json({ message: 'Filename dan actorId diperlukan, dan filename tidak valid.' });
    }

    const filePath = path.join(BASE_OUTPUT_DIR, username, filename);

    const rawData = await fs.readFile(filePath, 'utf-8');
    const items = JSON.parse(rawData);

    // Load apify config to get mapping
    const config = await fs.readFile(APIFY_CONFIG_PATH, 'utf-8');
    const apifyConfig = JSON.parse(config);
    const actorConfig = apifyConfig.actors.find(a => a.actorId === actorId);

    if (!actorConfig) {
      return res.status(400).json({ message: 'Konfigurasi actor tidak ditemukan.' });
    }

    // Normalize data using mapping
    const { normalizeApifyData } = require('../services/dataParser');
    const normalizedData = normalizeApifyData(items, actorConfig, actorConfig.platformId);

    res.json(normalizedData);
  } catch (error) {
    if (error.code === 'ENOENT') {
        return res.status(404).json({ message: 'File tidak ditemukan.' });
    }
    console.error("Gagal memproses videolist:", error);
    next(error);
  }
};