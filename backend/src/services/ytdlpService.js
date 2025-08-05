const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');
const config = require('../config/config'); // Impor konfigurasi

const TEMP_DIR = path.join(os.tmpdir(), 'video-scraper-downloads');

if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

// Fungsi helper untuk membangun argumen yt-dlp
const buildYtdlpArgs = (baseArgs) => {
  const { cookieBrowser } = config.ytdlp;
  if (cookieBrowser) {
    return [...baseArgs, '--cookies-from-browser', cookieBrowser];
  }
  return baseArgs;
};

const getVideoInfo = (videoUrl, quality = 'best') => {
  return new Promise((resolve, reject) => {
    console.log(`Mengambil informasi untuk: ${videoUrl} dengan kualitas: ${quality}`);
    
    const baseArgs = [
      '-f', quality,
      '--dump-json',
      '--no-playlist',
      videoUrl,
    ];
    const args = buildYtdlpArgs(baseArgs);

    const ytdlp = spawn('yt-dlp', args);

    let jsonData = '';
    ytdlp.stdout.on('data', (data) => {
      jsonData += data.toString();
    });

    ytdlp.stderr.on('data', (data) => {
      if (!data.toString().includes('download-only')) {
        console.error(`yt-dlp stderr: ${data}`);
      }
    });

    ytdlp.on('close', (code) => {
      if (code === 0) {
        try {
          const lines = jsonData.trim().split('\n');
          const lastLine = lines[lines.length - 1];
          const info = JSON.parse(lastLine);
          resolve(info);
        } catch (e) {
          console.error("JSON mentah:", jsonData);
          reject(new Error('Gagal mem-parsing output JSON dari yt-dlp.'));
        }
      } else {
        reject(new Error(`yt-dlp keluar dengan kode error: ${code}`));
      }
    });

    ytdlp.on('error', (err) => {
        console.error('Gagal menjalankan proses yt-dlp:', err);
        reject(new Error('Gagal menjalankan yt-dlp. Pastikan sudah terinstal secara global.'));
    });
  });
};

const downloadVideo = (videoUrl, format = 'best') => {
  return new Promise((resolve, reject) => {
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    const outputPath = path.join(TEMP_DIR, `download-${Date.now()}-${randomSuffix}.mp4`);

    console.log(`Memulai unduhan untuk: ${videoUrl} dengan format: ${format}`);
    console.log(`Output akan disimpan di: ${outputPath}`);

    const baseArgs = [
      '-f', format,
      '--merge-output-format', 'mp4',
      '-o', outputPath,
      '--no-playlist',
      videoUrl,
    ];
    const args = buildYtdlpArgs(baseArgs);

    const ytdlp = spawn('yt-dlp', args);

    ytdlp.stdout.on('data', (data) => {
      console.log(`yt-dlp stdout: ${data}`);
    });

    ytdlp.stderr.on('data', (data) => {
      console.error(`yt-dlp stderr: ${data}`);
    });

    ytdlp.on('close', (code) => {
      if (code === 0 && fs.existsSync(outputPath)) {
        console.log(`Video berhasil diunduh: ${outputPath}`);
        resolve(outputPath);
      } else {
        console.error(`yt-dlp keluar dengan kode error: ${code}`);
        reject(new Error(`Gagal mengunduh video. Kode keluar: ${code}`));
      }
    });

    ytdlp.on('error', (err) => {
        console.error('Gagal menjalankan proses yt-dlp:', err);
        reject(new Error('Gagal menjalankan yt-dlp. Pastikan sudah terinstal secara global.'));
    });
  });
};

const cleanupFile = (filePath) => {
    if (filePath && fs.existsSync(filePath)) {
        fs.unlink(filePath, (err) => {
            if (err) {
                console.error(`Gagal membersihkan file temporer ${filePath}:`, err);
            } else {
                console.log(`File temporer ${filePath} berhasil dihapus.`);
            }
        });
    }
};

module.exports = {
  getVideoInfo,
  downloadVideo,
  cleanupFile,
};