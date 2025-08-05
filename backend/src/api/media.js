const express = require('express');
const mediaController = require('../controllers/mediaController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

// @route   GET /api/media/download/:itemId
// @desc    Mengunduh video
// @access  Private
router.get('/download/history/:historyId', mediaController.redownloadFromHistory);

// @route   GET /api/media/preview/:itemId
// @desc    Mendapatkan stream untuk preview video
// @access  Private
router.get('/preview/:itemId', mediaController.previewVideo);

// @route   GET /api/media/info
// @desc    Mendapatkan informasi video (ukuran, dll) berdasarkan URL
// @access  Private
router.get('/info', mediaController.getVideoInfo);


module.exports = router;
// @route   GET /api/media/history
// @desc    Mengambil riwayat unduhan pengguna
// @access  Private
router.get('/history', mediaController.getDownloadHistory);


// @route   GET /api/media/history/all
// @desc    Mengambil semua riwayat unduhan (khusus admin)
// @access  Admin
router.get('/history/all', requireAdmin, mediaController.getAllDownloadHistory);
