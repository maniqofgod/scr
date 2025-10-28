const express = require('express');
const authRoutes = require('./auth');
const userRoutes = require('./users');
const adminRoutes = require('./admin');
const scrapeRoutes = require('./scrape');
const dataRoutes = require('./data');
const mediaRoutes = require('./media');
const keyRoutes = require('./keys');
const configRoutes = require('./config');
const analyticsRoutes = require('./analytics');
const filesRoutes = require('./files');
const youtubeRoutes = require('./youtube');
const notificationsRoutes = require('./notifications');

const router = express.Router();

// Public authentication routes
router.use('/auth', authRoutes);

// Admin-only routes
router.use('/admin', adminRoutes);

// Scraping routes
router.use('/scrape', scrapeRoutes);

// Data and media routes
router.use('/data', dataRoutes);
router.use('/media', mediaRoutes);

// User API key management routes
router.use('/keys', keyRoutes);

// Configuration routes
router.use('/config', configRoutes);

// Analytics routes
router.use('/analytics', analyticsRoutes);

// File management routes
router.use('/files', filesRoutes);
router.use('/users', userRoutes);

// YouTube routes
router.use('/youtube', youtubeRoutes);

// Notifications routes
router.use('/notifications', notificationsRoutes);

module.exports = router;