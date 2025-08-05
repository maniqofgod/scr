const passport = require('passport');

// Middleware untuk memeriksa apakah pengguna terotentikasi menggunakan JWT
const requireAuth = (req, res, next) => {
  passport.authenticate('jwt', { session: false }, (err, user, info) => {
    if (err) {
      return next(err);
    }
    if (!user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    req.user = user;
    next();
  })(req, res, next);
};

// Middleware untuk memeriksa apakah pengguna adalah admin
const requireAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  return res.status(403).json({ message: 'Akses ditolak. Memerlukan hak admin.' });
};

module.exports = {
  requireAuth,
  requireAdmin,
};