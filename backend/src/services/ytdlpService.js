const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');
const config = require('../config/config');

const TEMP_DIR = path.join(os.tmpdir(), 'video-scraper-downloads');
if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}
const COOKIE_FILE_PATH = path.join(__dirname, '..', 'config', 'cookies.json');

const cleanupFile = (filePath) => {
    if (filePath && fs.existsSync(filePath)) {
        fs.unlink(filePath, (err) => {
            if (err) console.error(`Gagal membersihkan file temporer ${filePath}:`, err);
            else console.log(`File temporer ${filePath} berhasil dihapus.`);
        });
    }
};

const createTempCookieFile = (videoUrl) => {
  if (!fs.existsSync(COOKIE_FILE_PATH)) return null;
  try {
    const allCookies = JSON.parse(fs.readFileSync(COOKIE_FILE_PATH, 'utf-8'));
    let platform;
    if (videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be')) platform = 'youtube';
    else if (videoUrl.includes('instagram.com')) platform = 'instagram';
    else if (videoUrl.includes('tiktok.com')) platform = 'tiktok';
    else if (videoUrl.includes('facebook.com')) platform = 'facebook';

    if (!platform || !allCookies[platform] || allCookies[platform].length === 0) {
      return null;
    }

    // Asumsikan cookie disimpan sebagai string format Netscape mentah
    const cookieData = allCookies[platform][0]; 
    if (typeof cookieData === 'string' && cookieData.trim()) {
      const tempCookiePath = path.join(TEMP_DIR, `cookie_${platform}_${Date.now()}.txt`);
      fs.writeFileSync(tempCookiePath, cookieData);
      console.log(`Membuat file cookie temporer untuk otentikasi: ${tempCookiePath}`);
      return tempCookiePath;
    }
  } catch (error) {
    console.error('Gagal memproses file cookie:', error);
  }
  return null;
};

const runYtdlp = (args, tempCookiePath) => {
    return new Promise((resolve, reject) => {
        const ytdlp = spawn('yt-dlp', args);
        let stdout = '';
        let stderr = '';
        ytdlp.stdout.on('data', (data) => { stdout += data.toString(); });
        ytdlp.stderr.on('data', (data) => { stderr += data.toString(); });
        ytdlp.on('close', (code) => {
            if (tempCookiePath) cleanupFile(tempCookiePath);
            if (code === 0) {
                resolve({ stdout, stderr });
            } else {
                console.error(`yt-dlp stderr: ${stderr}`);
                reject(new Error(`yt-dlp keluar dengan kode error: ${code}`));
            }
        });
        ytdlp.on('error', (err) => {
            if (tempCookiePath) cleanupFile(tempCookiePath);
            reject(err);
        });
    });
};

const getVideoInfo = async (videoUrl) => {
    console.log(`Mengambil informasi untuk: ${videoUrl}`);
    const tempCookiePath = createTempCookieFile(videoUrl);
    const args = ['--dump-json', '--no-playlist', videoUrl];
    if (tempCookiePath) {
        args.push('--cookies', tempCookiePath);
    }

    const maxRetries = 3;
    const retryDelay = 2000; // 2 detik

    for (let i = 0; i < maxRetries; i++) {
        try {
            const { stdout } = await runYtdlp(args, tempCookiePath);
            return JSON.parse(stdout.trim().split('\n').pop());
        } catch (error) {
            console.error(`Gagal mendapatkan info video (percobaan ${i + 1}/${maxRetries}):`, error.message);
            if (i === maxRetries - 1) {
                throw error;
            }
            await new Promise(res => setTimeout(res, retryDelay));
        }
    }
};

const downloadVideo = async (videoUrl) => {
    const tempCookiePath = createTempCookieFile(videoUrl);
    const outputPath = path.join(TEMP_DIR, `download-${Date.now()}-${Math.random().toString(36).substring(2, 8)}.mp4`);
    const args = ['--merge-output-format', 'mp4', '-o', outputPath, '--no-playlist', videoUrl];
    if (tempCookiePath) {
        args.push('--cookies', tempCookiePath);
    }

    const maxRetries = 3;
    const retryDelay = 2000; // 2 detik

    for (let i = 0; i < maxRetries; i++) {
        try {
            await runYtdlp(args, tempCookiePath);
            if (fs.existsSync(outputPath)) {
                return outputPath;
            } else {
                throw new Error('File output tidak ditemukan setelah unduhan selesai.');
            }
        } catch (error) {
            console.error(`Gagal mengunduh video (percobaan ${i + 1}/${maxRetries}):`, error.message);
            if (i === maxRetries - 1) {
                cleanupFile(outputPath);
                throw error;
            }
            await new Promise(res => setTimeout(res, retryDelay));
        }
    }
};

module.exports = {
  getVideoInfo,
  downloadVideo,
  cleanupFile,
};