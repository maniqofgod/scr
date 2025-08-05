const express = require('express');
const userController = require('../controllers/userController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Semua rute di sini memerlukan otentikasi dan hak admin
router.use(requireAuth, requireAdmin);

// @route   GET /api/admin/users
// @desc    Mendapatkan semua pengguna
// @access  Admin
router.get('/', userController.getAllUsers);

// @route   POST /api/admin/users
// @desc    Membuat pengguna baru
// @access  Admin
router.post('/', userController.createUser);

// @route   PUT /api/admin/users/:userId
// @desc    Memperbarui pengguna
// @access  Admin
router.put('/:userId', userController.updateUser);

// @route   DELETE /api/admin/users/:userId
// @desc    Menghapus pengguna
// @access  Admin
router.delete('/:userId', userController.deleteUser);

module.exports = router;