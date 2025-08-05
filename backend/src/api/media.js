const express = require('express');
const mediaController = require('../controllers/mediaController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

// @route   GET /api/media/download/:itemId
// @desc    Mengunduh video
// @access  Private
router.get('/download/:itemId', mediaController.downloadVideo);

// @route   GET /api/media/preview/:itemId
// @desc    Mendapatkan stream untuk preview video
// @access  Private
router.get('/preview/:itemId', mediaController.previewVideo);

// @route   GET /api/media/info
// @desc    Mendapatkan informasi video (ukuran, dll) berdasarkan URL
// @access  Private
router.get('/info', mediaController.getVideoInfo);


module.exports = router;