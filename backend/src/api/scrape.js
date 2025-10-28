const express = require('express');
const scrapeController = require('../controllers/scrapeController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Terapkan middleware otentikasi ke semua rute dalam file ini
router.use(requireAuth);

// Rute baru untuk mendapatkan konfigurasi scraper
router.get('/config', scrapeController.getScraperConfig);

router.post('/start', scrapeController.startScraping);
router.get('/status/:taskId', scrapeController.getTaskStatus);
router.post('/cancel/:taskId', scrapeController.cancelTask);
router.get('/active-tasks', scrapeController.getActiveTasks); // Sekarang dilindungi oleh router.use(requireAuth)
router.get('/history', scrapeController.getHistory);
router.delete('/history/:jobId', scrapeController.deleteHistory);

// Rute baru untuk mendapatkan konten file
router.get('/content/:filename', scrapeController.getFileContent);

module.exports = router;
// Rute baru untuk mendapatkan videolist sesuai mapping
router.get('/videolist', scrapeController.getVideoList);

module.exports = router;