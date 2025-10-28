const { Strategy: JwtStrategy, ExtractJwt } = require('passport-jwt');
const { Strategy: LocalStrategy } = require('passport-local');
const prisma = require('./db');
const bcrypt = require('bcryptjs');
const config = require('./config');



// Opsi untuk JWT Strategy
const jwtOptions = {
  secretOrKey: config.jwt.secret,
  jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
};

// JWT Strategy: Memverifikasi token untuk melindungi rute
const jwtLogin = new JwtStrategy(jwtOptions, async (payload, done) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (user) {
      return done(null, user);
    }
    return done(null, false);
  } catch (error) {
    return done(error, false);
  }
});

// Opsi untuk Local Strategy
const localOptions = { usernameField: 'username' };

// Local Strategy: Memverifikasi username dan password saat login
const localLogin = new LocalStrategy(localOptions, async (username, password, done) => {
  try {
    const user = await prisma.user.findUnique({ where: { username } });

    if (!user) {
      return done(null, false, { message: 'Username tidak ditemukan.' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return done(null, false, { message: 'Password salah.' });
    }

    return done(null, user);
  } catch (error) {
    return done(error);
  }
});


module.exports = (passport) => {
  passport.use(jwtLogin);
  passport.use(localLogin);
};