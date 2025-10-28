const express = require('express');
const multer = require('multer');
const mediaController = require('../controllers/mediaController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const upload = multer({ dest: 'uploads/' });

router.use(requireAuth);

// @route   GET /api/media/download/:itemId
// @desc    Mengunduh video
// @access  Private
router.get('/download/history/:historyId', mediaController.redownloadFromHistory);
// @route   GET /api/media/download/:itemId
// @desc    Mengunduh video
// @access  Private
router.get('/download/:itemId', mediaController.downloadVideo);

// @route   GET /api/media/preview/:itemId
// @desc    Mendapatkan stream untuk preview video
// @access  Private
router.get('/preview/:itemId', mediaController.previewVideo);

// @route   POST /api/media/preview-effect
// @desc    Mendapatkan stream untuk preview video dengan efek
// @access  Private
router.post('/preview-effect', upload.single('videoFile'), mediaController.previewVideoWithEffect);

// @route   GET /api/media/info
// @desc    Mendapatkan informasi video (ukuran, dll) berdasarkan URL
// @access  Private
router.get('/info', mediaController.getVideoInfo);

// @route   GET /api/media/history
// @desc    Mengambil riwayat unduhan pengguna
// @access  Private
router.get('/history', mediaController.getDownloadHistory);

// @route   GET /api/media/history/all
// @desc    Mengambil semua riwayat unduhan (khusus admin)
// @access  Admin
router.get('/history/all', requireAdmin, mediaController.getAllDownloadHistory);

// @route   DELETE /api/media/history/:id
// @desc    Menghapus riwayat unduhan individual
// @access  Private
router.delete('/history/:id', mediaController.deleteDownloadHistory);

// @route   DELETE /api/media/history/all
// @desc    Menghapus semua riwayat unduhan
// @access  Private
router.delete('/history/all', mediaController.deleteAllDownloadHistory);

module.exports = router;
