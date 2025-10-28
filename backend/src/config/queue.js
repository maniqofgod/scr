const { Queue } = require('bullmq');
require('dotenv').config();

// Konfigurasi koneksi ke Redis
const connection = {
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: process.env.REDIS_PORT || 6379,
  // Menambahkan opsi untuk mencoba kembali koneksi agar lebih tangguh
  maxRetriesPerRequest: null, 
  enableReadyCheck: false,
};

// Membuat instance antrian baru untuk tugas scraping
const scrapeQueue = new Queue('scrape-tasks', { connection });


// Menambahkan penanganan error untuk mencegah crash
scrapeQueue.on('error', (err) => {
  console.error('[BullMQ] Terjadi error pada koneksi antrian Redis:', err.message);
  console.error('[BullMQ] Pastikan server Redis Anda berjalan dan dapat diakses.');
});


console.log('Antrian tugas (BullMQ) berhasil dikonfigurasi.');

module.exports = {
    scrapeQueue,
    connection, // Ekspor koneksi untuk digunakan oleh worker
};