const jwt = require('jsonwebtoken');
const config = require('../config/config');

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

exports.login = (req, res) => {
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

exports.getCurrentUser = (req, res) => {
  res.json({
    id: req.user.id,
    username: req.user.username,
    role: req.user.role,
  });
};


