const userService = require('../services/userService');

// Kontroler untuk membuat pengguna baru
exports.createUser = async (req, res, next) => {
  try {
    // Validasi dasar
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ message: 'Username dan password diperlukan.' });
    }

    const user = await userService.createUser(req.body);
    res.status(201).json(user);
  } catch (error) {
    // Tangani error jika username sudah ada
    if (error.code === 'P2002' && error.meta?.target?.includes('username')) {
      return res.status(409).json({ message: 'Username sudah digunakan.' });
    }
    next(error);
  }
};

// Kontroler untuk mendapatkan semua pengguna
exports.getAllUsers = async (req, res, next) => {
  try {
    const users = await userService.findAllUsers();
    res.json(users);
  } catch (error) {
    next(error);
  }
};

// Kontroler untuk memperbarui pengguna
exports.updateUser = async (req, res, next) => {
  try {
    const userId = parseInt(req.params.userId, 10);
    const user = await userService.updateUser(userId, req.body);
    if (!user) {
      return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
    }
    res.json(user);
  } catch (error) {
    next(error);
  }
};

// Kontroler untuk menghapus pengguna
exports.deleteUser = async (req, res, next) => {
  try {
    const userId = parseInt(req.params.userId, 10);
    await userService.deleteUser(userId);
    res.status(204).send(); // No Content
  } catch (error) {
    // Tangani error jika pengguna tidak ditemukan
    if (error.code === 'P2025') {
        return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
    }
    next(error);
  }
};