const path = require('path');
const fs = require('fs/promises');

/**
 * Membersihkan string untuk digunakan sebagai nama file yang aman.
 * @param {string} name - Nama asli.
 * @returns {string} Nama yang sudah dibersihkan.
 */
function cleanFilename(name) {
    if (!name) return '';
    const cleaned = String(name).trim().replace(/[\\/*?:"<>|]/g, '');
    return cleaned.substring(0, 150) || `media_${Date.now()}`;
}

/**
 * Memformat durasi dalam detik menjadi format HH:MM:SS atau MM:SS.
 * @param {number} seconds - Durasi dalam detik.
 * @returns {string} Durasi yang diformat.
 */
function formatDuration(seconds) {
    if (typeof seconds !== 'number' || seconds < 0) return 'N/A';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) {
        return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Mengambil nilai dari objek bersarang menggunakan path string (misal: 'a.b.c').
 * @param {object} dataDict - Objek sumber.
 * @param {string} keyPath - Path kunci.
 * @returns {*} Nilai yang ditemukan atau null.
 */
function getNestedValue(dataDict, keyPath) {
    if (!keyPath) return null;
    return keyPath.split('.').reduce((acc, key) => {
        return (acc && typeof acc === 'object' && key in acc) ? acc[key] : null;
    }, dataDict);
}

/**
 * Menormalisasi data mentah dari Apify berdasarkan konfigurasi aktor.
 * @param {Array<object>} rawData - Array data mentah dari dataset Apify.
 * @param {object} actorConfig - Objek konfigurasi untuk aktor spesifik.
 * @returns {Array<object>} Array data yang sudah dinormalisasi.
 */
function normalizeApifyData(rawData, actorConfig, platformId) {
    const normalizedList = [];
    const { mapping } = actorConfig;

    if (!mapping) {
        console.warn(`Peringatan: Tidak ada 'mapping' ditemukan untuk ${platformId}. Mengembalikan data mentah.`);
        return rawData.map(item => ({ ...item, platform: platformId }));
    }

    for (const item of rawData) {
        const videoCheckKey = mapping.is_video_check;
        if (videoCheckKey && getNestedValue(item, videoCheckKey) === false) {
            continue; 
        }

        let videoUrl = getNestedValue(item, mapping.url);
        const title = getNestedValue(item, mapping.title) || 'Tanpa Judul';

        if (!videoUrl && platformId.startsWith('tiktok')) {
            const author = getNestedValue(item, mapping.author);
            const id = getNestedValue(item, mapping.id);
            if (author && id) {
                videoUrl = `https://www.tiktok.com/@${author}/video/${id}`;
            }
        }

        if (!videoUrl && !mapping.url) {
           // Jika tidak ada pemetaan URL, asumsikan item valid
        } else if (!videoUrl) {
            continue;
        }

        const duration = getNestedValue(item, mapping.duration);

        normalizedList.push({
            platform: platformId,
            id: getNestedValue(item, mapping.id),
            url: videoUrl,
            webpage_url: getNestedValue(item, mapping.webpage_url),
            title: title,
            thumbnail: getNestedValue(item, mapping.thumbnail),
            author: getNestedValue(item, mapping.author),
            play_count: getNestedValue(item, mapping.play_count) || 0,
            like_count: getNestedValue(item, mapping.like_count) || 0,
            duration: duration,
            filename: cleanFilename(title),
            raw: item,
        });
    }
    return normalizedList;
}

module.exports = {
    normalizeApifyData,
    cleanFilename,
};