const express = require('express');
const router = express.Router();
const { getUserNotifications, markAsRead } = require('../controllers/notificationController');
const { requireAuth } = require('../middleware/auth'); // Asumsi middleware otentikasi sudah ada

// Dapatkan semua notifikasi untuk pengguna yang sedang login
router.get('/', requireAuth, getUserNotifications);

// Tandai notifikasi sebagai sudah dibaca
router.put('/:id/read', requireAuth, markAsRead);

module.exports = router;