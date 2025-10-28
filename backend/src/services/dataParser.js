const path = require('path');
const fs = require('fs/promises');

/**
 * Membersihkan string untuk digunakan sebagai nama file yang aman.
 * @param {string} name - Nama asli.
 * @returns {string} Nama yang sudah dibersihkan.
 */
function cleanFilename(name) {
    if (!name) return '';
    let cleaned = String(name).trim();

    // Ganti karakter Unicode/non-ASCII dengan underscore untuk menghindari masalah encoding
    cleaned = cleaned.replace(/[^\x20-\x7E]/g, '_');

    // Hapus karakter yang tidak valid untuk filename
    cleaned = cleaned.replace(/[\\/*?:"<>|]/g, '');

    // Ganti multiple underscore dengan single
    cleaned = cleaned.replace(/_+/g, '_');

    // Hapus underscore di awal/akhir
    cleaned = cleaned.replace(/^_+|_+$/g, '');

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
 * Mengurai string durasi (HH:MM:SS atau detik) menjadi total detik.
 * @param {string|number} duration - Durasi dalam format string atau detik.
 * @returns {number|null} Total detik atau null jika tidak valid.
 */
function parseDurationToSeconds(duration) {
    if (typeof duration === 'number') {
        return duration;
    }
    if (typeof duration !== 'string') {
        return null;
    }

    const parts = duration.split(':').map(Number);
    if (parts.some(isNaN)) {
        return null;
    }

    if (parts.length === 3) { // HH:MM:SS
        return parts[0] * 3600 + parts[1] * 60 + parts[2];
    }
    if (parts.length === 2) { // MM:SS
        return parts[0] * 60 + parts[1];
    }
    if (parts.length === 1) { // SS
        return parts[0];
    }
    return null;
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

    console.log(`[dataParser] Normalisasi data untuk ${platformId}`);
    console.log(`[dataParser] Input rawData length: ${rawData.length}`);
    console.log(`[dataParser] Mapping yang digunakan:`, JSON.stringify(mapping, null, 2));

    if (!mapping) {
        console.warn(`Peringatan: Tidak ada 'mapping' ditemukan untuk ${platformId}. Mengembalikan data mentah.`);
        return rawData.map(item => ({ ...item, platform: platformId }));
    }

    // Platform-specific configurations dari actor config
    const platformSpecificConfig = actorConfig.platformSpecific || {};

    // Pre-process rawData untuk Apify API v2 compatibility
    let processedRawData = rawData;
    if (rawData.length > 0) {
        const firstItem = rawData[0];
        // Check for v2 structure: if item has 'data' field containing array
        if (firstItem.data && Array.isArray(firstItem.data)) {
            console.log(`[dataParser] Detected Apify v2 structure with 'data' field. Unwrapping...`);
            processedRawData = firstItem.data;
        }
        // Check for v2 structure: if item has 'output' field containing array
        else if (firstItem.output && Array.isArray(firstItem.output)) {
            console.log(`[dataParser] Detected Apify v2 structure with 'output' field. Unwrapping...`);
            processedRawData = firstItem.output;
        }
        // Check for v2 structure: if item has 'results' field containing array
        else if (firstItem.results && Array.isArray(firstItem.results)) {
            console.log(`[dataParser] Detected Apify v2 structure with 'results' field. Unwrapping...`);
            processedRawData = firstItem.results;
        }
    }

    for (const item of processedRawData) {
        console.log(`[dataParser] Memproses item ${rawData.indexOf(item) + 1}/${rawData.length} untuk ${platformId}:`, JSON.stringify(item, null, 2));

        // Check if item is a video
        const videoCheckKey = mapping.is_video_check;
        const isVideo = videoCheckKey ? getNestedValue(item, videoCheckKey) : true;

        if (!isVideo) {
            console.log(`[dataParser] Item dilewati karena bukan video`);
            continue;
        }

        // Get video URL from mapping
        let videoUrl = getNestedValue(item, mapping.url);
        

        // Platform-specific URL generation
        if (!videoUrl && platformSpecificConfig.urlGeneration) {
            const { authorField, idField, template } = platformSpecificConfig.urlGeneration;
            const author = getNestedValue(item, authorField || mapping.author);
            const id = getNestedValue(item, idField || mapping.id);
            if (author && id && template) {
                videoUrl = template.replace('{author}', author).replace('{id}', id);
            }
        }

        // Platform-specific URL mapping (untuk Facebook, dll)
        if (platformSpecificConfig.urlMapping && !videoUrl) {
            const urlMapping = platformSpecificConfig.urlMapping;
            for (const urlKey of urlMapping) {
                videoUrl = getNestedValue(item, urlKey);
                if (videoUrl) break;
            }
        }

        // Skip if no URL found (unless platform allows it)
        const skipIfNoUrl = platformSpecificConfig.skipIfNoUrl !== false;
        if (!videoUrl && skipIfNoUrl) {
            continue;
        }

        // Get title
        let title = getNestedValue(item, mapping.title) || 'Tanpa Judul';

        // Platform-specific title mapping
        if (platformSpecificConfig.titleMapping && !title) {
            const titleMapping = platformSpecificConfig.titleMapping;
            for (const titleKey of titleMapping) {
                title = getNestedValue(item, titleKey) || title;
                if (title && title !== 'Tanpa Judul') break;
            }
        }

        console.log(`[dataParser] URL yang ditemukan: ${videoUrl}`);
        console.log(`[dataParser] Title yang ditemukan: ${title}`);

        // Get duration
        let durationValue = getNestedValue(item, mapping.duration);
        let formattedDuration = 0;

        // Handle duration format from mapping
        if (durationValue !== null && durationValue !== undefined) {
            if (mapping.duration_format === 'milliseconds') {
                durationValue = durationValue / 1000; // Convert ms to seconds
            }
            formattedDuration = parseDurationToSeconds(durationValue) || 0;
        }

        // Platform-specific duration handling
        if (platformSpecificConfig.durationMapping && (!durationValue || durationValue === 0)) {
            const durationMapping = platformSpecificConfig.durationMapping;
            for (const durationKey of durationMapping) {
                const mappedDuration = getNestedValue(item, durationKey);
                if (mappedDuration) {
                    if (typeof mappedDuration === 'number' && durationKey.includes('ms')) {
                        durationValue = mappedDuration / 1000; // Convert ms to seconds
                    } else {
                        durationValue = mappedDuration;
                    }
                    break;
                }
            }
        }

        // Get dimensions
        let height = null;
        let width = null;
        if (platformSpecificConfig.dimensionFields && item.videoMeta) {
            height = item.videoMeta.height || null;
            width = item.videoMeta.width || null;
        }

        // Platform-specific ID handling
        let itemId = getNestedValue(item, mapping.id);
        if (platformSpecificConfig.idMapping && !itemId) {
            const idMapping = platformSpecificConfig.idMapping;
            for (const idKey of idMapping) {
                itemId = getNestedValue(item, idKey);
                if (itemId) break;
            }
        }

        // Platform-specific play count handling
        let playCount = getNestedValue(item, mapping.play_count) || 0;
        if (platformSpecificConfig.playCountMapping && (!playCount || playCount === 0)) {
            const playCountMapping = platformSpecificConfig.playCountMapping;
            for (const playKey of playCountMapping) {
                const mappedPlayCount = getNestedValue(item, playKey);
                if (mappedPlayCount) {
                    playCount = mappedPlayCount;
                    break;
                }
            }
        }

        normalizedList.push({
            id: itemId,
            url: videoUrl,
            webpage_url: getNestedValue(item, mapping.webpage_url),
            title: title,
            thumbnail: getNestedValue(item, mapping.thumbnail),
            author: getNestedValue(item, mapping.author),
            play_count: playCount,
            like_count: getNestedValue(item, mapping.like_count) || 0,
            duration: formattedDuration,
            filename: cleanFilename(title),
            height: height,
            width: width,
        });
    }

    console.log(`[dataParser] Proses normalisasi selesai untuk ${platformId}`);
    console.log(`[dataParser] Total item yang berhasil dinormalisasi: ${normalizedList.length}`);
    return normalizedList;
}

module.exports = {
    normalizeApifyData,
    cleanFilename,
    parseDurationToSeconds,
};