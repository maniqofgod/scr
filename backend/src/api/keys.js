const express = require('express');
const { requireAuth } = require('../middleware/auth');
const apiKeyController = require('../controllers/apiKeyController');

const router = express.Router();

// Middleware untuk memastikan hanya pengguna terotentikasi yang bisa mengakses
router.use(requireAuth);

// Rute untuk manajemen kunci API milik pengguna
router.get('/', apiKeyController.getUserApiKeys);
router.post('/', apiKeyController.addUserApiKey);
router.delete('/:id', apiKeyController.deleteUserApiKey);
router.put('/:id/set-active', apiKeyController.setActiveUserApiKey);
router.post('/:id/validate', apiKeyController.validateUserApiKey);

module.exports = router;