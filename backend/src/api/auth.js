const express = require('express');
const passport = require('passport');
const authController = require('../controllers/authController');
const dataDeletionController = require('../controllers/dataDeletionController');

const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Middleware otentikasi lokal untuk rute login
const requireLogin = passport.authenticate('local', { session: false });



// @route   POST /api/auth/login
// @desc    Login pengguna dan mendapatkan token JWT
// @access  Public
router.post('/login', requireLogin, authController.login);



// @route   POST /api/auth/delete-account
// @desc    Meminta penghapusan data pengguna
// @access  Public
router.post('/delete-account', dataDeletionController.requestDataDeletion);

// @route   GET /api/auth/verify-deletion/:token
// @desc    Verifikasi dan eksekusi penghapusan data
// @access  Public
router.get('/verify-deletion/:token', dataDeletionController.verifyAndDeleteData);

// @route   GET /api/auth/deletion-status/:email
// @desc    Mengecek status penghapusan data
// @access  Public
router.get('/deletion-status/:email', dataDeletionController.getDeletionStatus);













// @route   GET /api/auth/me
// @desc    Mendapatkan data pengguna yang sedang login
// @access  Private
router.get('/me', requireAuth, authController.getCurrentUser);

module.exports = router;