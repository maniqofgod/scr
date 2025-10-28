const app = require('./app');
const config = require('./config/config');
// const YouTubeScheduler = require('./scheduler'); // Dinonaktifkan
// Load scrape worker to handle scraping tasks
require('./workers/scrapeWorker');
const { Server } = require('socket.io');
const http = require('http');

console.log('Backend: Loading config and app...');

try {
  console.log('Backend: Config loaded - PORT:', config.port);

  const PORT = config.port;
  console.log('Backend: Starting server on port', PORT);

  // Initialize YouTube scheduler (Dinonaktifkan)
  // const scheduler = new YouTubeScheduler();
  // scheduler.start();

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: [
        'http://localhost:3000',
        'http://localhost:3066',
        'https://localhost:3066',
        'https://bots.1337.edu.pl'
      ],
      credentials: true,
    }
  });

  // Socket.IO connection handling
  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('join_room', (userId) => {
      socket.join(userId.toString());
      console.log(`User ${socket.id} joined room: ${userId}`);
    });

    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
    });
  });

  server.listen(PORT, () => {
    console.log(`✅ Server berhasil berjalan di port ${PORT}`);
    console.log(`🌐 API tersedia di: http://localhost:${PORT}`);
  });

  // Export io for use in other modules
  module.exports.io = io;

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`❌ Port ${PORT} sudah digunakan. Silakan gunakan port lain atau hentikan proses yang menggunakan port tersebut.`);
    } else {
      console.error('❌ Error server:', error.message);
    }
    process.exit(1);
  });

} catch (error) {
  console.error('❌ Error saat startup:', error.message);
  console.error('Stack trace:', error.stack);
  process.exit(1);
}