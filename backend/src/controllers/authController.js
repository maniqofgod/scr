const jwt = require('jsonwebtoken');
const config = require('../config/config');

// Fungsi untuk menghasilkan token JWT
function generateToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      role: user.role,
    },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );
}

// Kontroler untuk login
exports.login = (req, res) => {
  // Passport.js akan melampirkan user ke req.user setelah otentikasi berhasil
  const token = generateToken(req.user);
  res.json({
    message: 'Login berhasil!',
    user: {
      id: req.user.id,
      username: req.user.username,
      role: req.user.role,
    },
    token,
  });
};

// Kontroler untuk mendapatkan data pengguna saat ini
exports.getCurrentUser = (req, res) => {
  // Middleware requireAuth akan memastikan req.user ada
  res.json({
    id: req.user.id,
    username: req.user.username,
    role: req.user.role,
  });
};