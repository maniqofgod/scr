const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');
const config = require('../config/config');

const DEFAULT_TEMP_DIR = path.join(os.tmpdir(), 'video-scraper-downloads');
if (!fs.existsSync(DEFAULT_TEMP_DIR)) {
  fs.mkdirSync(DEFAULT_TEMP_DIR, { recursive: true });
}
const COOKIE_FILE_PATH = path.join(__dirname, '..', 'config', 'cookies.json');
const DOUYIN_COOKIE_FILE_PATH = path.join(__dirname, '..', 'config', 'douyin_cookies.txt');

const cleanupFile = (filePath) => {
    if (filePath && fs.existsSync(filePath)) {
        fs.unlink(filePath, (err) => {
            if (err) console.error(`Gagal membersihkan file temporer ${filePath}:`, err);
            else console.log(`File temporer ${filePath} berhasil dihapus.`);
        });
    }
};

const createTempCookieFile = (videoUrl) => {
  console.log(`Mencoba membuat file cookie temporer untuk URL: ${videoUrl}`);
  if (!fs.existsSync(COOKIE_FILE_PATH)) {
    console.warn(`File cookie tidak ditemukan di: ${COOKIE_FILE_PATH}`);
    return null;
  }
  try {
    const allCookies = JSON.parse(fs.readFileSync(COOKIE_FILE_PATH, 'utf-8'));
    let platform;
    if (videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be')) platform = 'youtube';
    else if (videoUrl.includes('instagram.com')) platform = 'instagram';
    else if (videoUrl.includes('tiktok.com') || videoUrl.includes('douyin.com') || videoUrl.includes('v5-dy-o-abtest.zjcdn.com')) platform = 'douyin'; // Mengubah 'tiktok' menjadi 'douyin' untuk Douyin
    else if (videoUrl.includes('facebook.com')) platform = 'facebook';
    else if (videoUrl.includes('ok.ru')) platform = 'okru';

    console.log(`Platform terdeteksi: ${platform}`);

    if (!platform) {
      console.warn(`Platform tidak dikenali untuk URL: ${videoUrl}`);
      return null;
    }

    // Skip cookies for YouTube as public videos don't require them and invalid cookies cause issues
    if (platform === 'youtube') {
      console.log(`Skipping cookies for YouTube as they are not required for public videos.`);
      return null;
    }

    let cookieData = null;

    if (platform === 'douyin') {
      // Untuk Douyin, gunakan file douyin_cookies.txt langsung
      if (fs.existsSync(DOUYIN_COOKIE_FILE_PATH)) {
        console.log(`Menggunakan file cookie Douyin: ${DOUYIN_COOKIE_FILE_PATH}`);
        const tempCookiePath = path.join(DEFAULT_TEMP_DIR, `cookie_${platform}_${Date.now()}.txt`);
        // Copy isi file douyin_cookies.txt ke temp file
        fs.copyFileSync(DOUYIN_COOKIE_FILE_PATH, tempCookiePath);
        console.log(`Membuat file cookie temporer untuk otentikasi Douyin: ${tempCookiePath}`);
        return tempCookiePath;
      } else {
        console.warn(`File cookie Douyin tidak ditemukan di: ${DOUYIN_COOKIE_FILE_PATH}`);
        return null;
      }
    } else {
      // Untuk platform lain, gunakan cookies.json
      if (!allCookies[platform] || allCookies[platform].length === 0) {
        console.warn(`Tidak ada cookie yang ditemukan untuk platform ${platform} di ${COOKIE_FILE_PATH}.`);
        return null;
      }

      cookieData = allCookies[platform][0];
      if (typeof cookieData === 'string' && cookieData.trim()) {
        console.log(`Cookie data ditemukan untuk ${platform}. Panjang: ${cookieData.length}`);
        const tempCookiePath = path.join(DEFAULT_TEMP_DIR, `cookie_${platform}_${Date.now()}.txt`);
        fs.writeFileSync(tempCookiePath, cookieData);
        console.log(`Membuat file cookie temporer untuk otentikasi: ${tempCookiePath}`);
        return tempCookiePath;
      } else {
        console.warn(`Format cookie tidak valid untuk platform ${platform} di ${COOKIE_FILE_PATH}. Harap pastikan itu adalah string format Netscape.`);
        return null;
      }
    }
  } catch (error) {
    console.error('Gagal memproses file cookie:', error);
  }
  return null;
};

const runYtdlp = (args, tempCookiePath) => {
    return new Promise((resolve, reject) => {
        console.log(`[ytdlpService] Menjalankan yt-dlp dengan argumen: ${args.join(' ')}`);
        const ytdlp = spawn('py', ['-m', 'yt_dlp', ...args], {
            stdio: ['pipe', 'pipe', 'pipe'],
            windowsHide: true
        });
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
    const args = ['--dump-json', videoUrl, '--user-agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.0.0 Safari/537.36', '--referer', 'https://www.douyin.com/'];
    if (tempCookiePath) {
        args.push('--cookies', tempCookiePath);
        console.log(`Menambahkan argumen cookie: --cookies ${tempCookiePath}`);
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

const downloadVideo = async (videoUrl, format = 'best', outputDir = DEFAULT_TEMP_DIR) => {
    const tempCookiePath = createTempCookieFile(videoUrl);
    const outputPath = path.join(outputDir, `download-${Date.now()}-${Math.random().toString(36).substring(2, 8)}.mp4`);
    const args = ['--merge-output-format', 'mp4', '-o', outputPath, videoUrl, '--user-agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.0.0 Safari/537.36'];
    args.push('--sleep-requests', '5'); // Menambahkan penundaan 5 detik antara permintaan
    args.push('--referer', 'https://www.douyin.com/');
    if (tempCookiePath) {
        args.push('--cookies', tempCookiePath);
        console.log(`Menambahkan argumen cookie untuk unduhan: --cookies ${tempCookiePath}`);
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

const downloadAudio = async (videoUrl, outputDir = DEFAULT_TEMP_DIR) => {
    const tempCookiePath = createTempCookieFile(videoUrl);
    const outputPath = path.join(outputDir, `audio-${Date.now()}-${Math.random().toString(36).substring(2, 8)}.mp3`);
    // Menggunakan -x --audio-format mp3 untuk mengunduh hanya audio sebagai mp3
    const args = ['-x', '--audio-format', 'mp3', '-o', outputPath, videoUrl, '--user-agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.0.0 Safari/537.36'];
    args.push('--sleep-requests', '5');
    args.push('--referer', 'https://www.douyin.com/');
    if (tempCookiePath) {
        args.push('--cookies', tempCookiePath);
        console.log(`Menambahkan argumen cookie untuk unduhan audio: --cookies ${tempCookiePath}`);
    }

    const maxRetries = 3;
    const retryDelay = 2000; // 2 detik

    for (let i = 0; i < maxRetries; i++) {
        try {
            await runYtdlp(args, tempCookiePath);
            if (fs.existsSync(outputPath)) {
                return outputPath;
            } else {
                throw new Error('File output audio tidak ditemukan setelah unduhan selesai.');
            }
        } catch (error) {
            console.error(`Gagal mengunduh audio (percobaan ${i + 1}/${maxRetries}):`, error.message);
            if (i === maxRetries - 1) {
                cleanupFile(outputPath);
                throw error;
            }
            await new Promise(res => setTimeout(res, retryDelay));
        }
    }
};

const searchAudio = async (query) => {
    console.log(`Mencari audio untuk query: ${query}`);
    const args = [`ytsearch10:${query}`, '--dump-json', '--flat-playlist', '--user-agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.0.0 Safari/537.36'];

    try {
        const { stdout } = await runYtdlp(args, null);
        const lines = stdout.trim().split('\n');
        const results = lines.map(line => JSON.parse(line));
        return results.map(info => ({
            id: info.id,
            title: info.title,
            duration_string: info.duration_string,
            uploader: info.uploader,
            webpage_url: info.webpage_url,
            thumbnail: info.thumbnail
        }));
    } catch (error) {
        console.error('Gagal mencari audio:', error.message);
        throw error;
    }
};

module.exports = {
  getVideoInfo,
  downloadVideo,
  downloadAudio,
  cleanupFile,
  searchAudio,
};
