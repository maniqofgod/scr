const express = require('express');
const passport = require('passport');
const authController = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Middleware otentikasi lokal untuk rute login
const requireLogin = passport.authenticate('local', { session: false });

// @route   POST /api/auth/login
// @desc    Login pengguna dan mendapatkan token JWT
// @access  Public
router.post('/login', requireLogin, authController.login);

// @route   GET /api/auth/me
// @desc    Mendapatkan data pengguna yang sedang login
// @access  Private
router.get('/me', requireAuth, authController.getCurrentUser);

module.exports = router;