const express = require('express');
const dataController = require('../controllers/dataController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Semua rute di sini memerlukan otentikasi
router.use(requireAuth);

// @route   GET /api/data/files
// @desc    Mendapatkan daftar file JSON hasil scrape
// @access  Private
router.get('/files', dataController.getFiles);

// @route   POST /api/data/files/load
// @desc    Memuat file JSON tertentu ke dalam state aktif
// @access  Private
router.post('/files/load', dataController.loadFile);

// @route   DELETE /api/data/files
// @desc    Menghapus file JSON
// @access  Private
router.delete('/files', dataController.deleteFile);

// @route   GET /api/data/items
// @desc    Mendapatkan daftar item yang sudah dinormalisasi dari file yang aktif
// @access  Private
// @route   GET /api/data/youtube-scraper-results
// @desc    Mendapatkan semua hasil scraper YouTube untuk dropdown
// @access  Private
router.get('/youtube-scraper-results', dataController.getYouTubeScraperResults);

router.get('/items', dataController.getItems);

module.exports = router;
// @route   GET /api/data/actors
// @desc    Mendapatkan daftar aktor Apify yang tersedia
// @access  Private
router.get('/actors', dataController.getAvailableActors);