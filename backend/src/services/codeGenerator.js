const fs = require('fs/promises');
const path = require('path');

/**
 * Generator kode otomatis berdasarkan konfigurasi aktor
 * Menghasilkan kode khusus untuk dataParser, scrapeWorker, ytdlpService, dll.
 */
class CodeGenerator {
    constructor() {
        this.templates = {};
        this.loadTemplates();
    }

    async loadTemplates() {
        // Template untuk berbagai file
        this.templates = {
            dataParser: this.getDataParserTemplate(),
            scrapeWorker: this.getScrapeWorkerTemplate(),
            ytdlpService: this.getYtdlpServiceTemplate(),
            downloaderPage: this.getDownloaderPageTemplate(),
            videoList: this.getVideoListTemplate()
        };
    }

    /**
     * Menghasilkan kode untuk semua file berdasarkan konfigurasi aktor
     * @param {Object} actorConfig - Konfigurasi aktor
     * @returns {Object} Kode yang dihasilkan untuk setiap file
     */
    async generateCode(actorConfig) {
        const generatedCode = {};

        // Generate kode untuk setiap file
        generatedCode.dataParser = this.generateDataParserCode(actorConfig);
        generatedCode.scrapeWorker = this.generateScrapeWorkerCode(actorConfig);
        generatedCode.ytdlpService = this.generateYtdlpServiceCode(actorConfig);
        generatedCode.previewController = this.generatePreviewCode(actorConfig);
        generatedCode.downloaderPage = this.generateDownloaderPageCode(actorConfig);
        generatedCode.videoList = this.generateVideoListCode(actorConfig);

        return generatedCode;
    }

    /**
     * Menghasilkan kode khusus untuk dataParser.js
     */
    generateDataParserCode(actorConfig) {
        const { platformId, mapping, displayName } = actorConfig;
        const platformUpper = platformId.charAt(0).toUpperCase() + platformId.slice(1);

        let code = '/**\n';
        code += ' * Kode khusus untuk parsing data ' + displayName + ' (' + platformId + ')\n';
        code += ' * Dihasilkan otomatis dari konfigurasi aktor\n';
        code += ' */\n\n';
        code += 'function normalize' + platformUpper + 'Data(rawData, actorConfig, platformId) {\n';
        code += '    const normalizedList = [];\n';
        code += '    const { mapping } = actorConfig;\n\n';
        code += '    console.log(\`[dataParser] Normalisasi data untuk ${platformId}\`);\n';
        code += '    console.log(\`[dataParser] Input rawData length: ${rawData.length}\`);\n';
        code += '    console.log(\`[dataParser] Mapping yang digunakan:\`, JSON.stringify(mapping, null, 2));\n\n';
        code += '    if (!mapping) {\n';
        code += '        console.warn(\`Peringatan: Tidak ada \'mapping\' ditemukan untuk ${platformId}. Mengembalikan data mentah.\`);\n';
        code += '        return rawData.map(item => ({ ...item, platform: platformId }));\n';
        code += '    }\n\n';
        code += '    for (const item of rawData) {\n';
        code += '        console.log(\`[dataParser] Memproses item ${rawData.indexOf(item) + 1}/${rawData.length} untuk ${platformId}:\`, JSON.stringify(item, null, 2));\n\n';
        code += '        // Cek apakah item adalah video\n';
        code += '        const videoCheckKey = mapping.is_video_check;\n';
        code += '        if (videoCheckKey && getNestedValue(item, videoCheckKey) === false) {\n';
        code += '            console.log(\`[dataParser] Item dilewati karena bukan video\`);\n';
        code += '            continue;\n';
        code += '        }\n\n';
        code += '        let videoUrl = getNestedValue(item, mapping.url);\n';
        code += '        const title = getNestedValue(item, mapping.title) || \'Tanpa Judul\';\n\n';
        code += '        console.log(\`[dataParser] URL yang ditemukan: ${videoUrl}\`);\n';
        code += '        console.log(\`[dataParser] Title yang ditemukan: ${title}\`);\n\n';
        code += '        // Logika khusus untuk ' + displayName + '\n\n';
        code += '        if (!videoUrl) {\n';
        code += '            if (platformId.startsWith("tiktok")) {\n';
        code += '                const author = getNestedValue(item, mapping.author);\n';
        code += '                const id = getNestedValue(item, mapping.id);\n';
        code += '                if (author && id) {\n';
        code += '                    videoUrl = "https://www.tiktok.com/@" + author + "/video/" + id;\n';
        code += '                }\n';
        code += '            }\n';
        code += '        }\n\n';
        code += '        if (!videoUrl && mapping.url) {\n';
        code += '            continue;\n';
        code += '        }\n\n';
        code += '        let durationValue = getNestedValue(item, mapping.duration);\n';
        code += '        let formattedDuration = 0;\n';
        code += '        if (durationValue !== null) {\n';
        code += '            formattedDuration = parseDurationToSeconds(durationValue) || 0;\n';
        code += '        }\n\n';
        code += '        // Ekstraksi dimensi untuk platform tertentu\n';
        code += '        let height = null;\n';
        code += '        let width = null;\n';
        code += '        if (platformId.toLowerCase().includes(\'douyin\') && item.videoMeta) {\n';
        code += '            height = item.videoMeta.height || null;\n';
        code += '            width = item.videoMeta.width || null;\n';
        code += '        }\n\n';
        code += '        normalizedList.push({\n';
        code += '            platform: platformId,\n';
        code += '            id: getNestedValue(item, mapping.id),\n';
        code += '            url: videoUrl,\n';
        code += '            webpage_url: getNestedValue(item, mapping.webpage_url),\n';
        code += '            title: getNestedValue(item, mapping.title) || \'Tanpa Judul\',\n';
        code += '            thumbnail: getNestedValue(item, mapping.thumbnail),\n';
        code += '            author: getNestedValue(item, mapping.author),\n';
        code += '            play_count: getNestedValue(item, mapping.play_count) || 0,\n';
        code += '            like_count: getNestedValue(item, mapping.like_count) || 0,\n';
        code += '            duration: formattedDuration,\n';
        code += '            filename: cleanFilename(getNestedValue(item, mapping.title) || \'Tanpa Judul\'),\n';
        code += '            height: height,\n';
        code += '            width: width,\n';
        code += '            raw: item,\n';
        code += '        });\n';
        code += '    }\n\n';
        code += '    console.log(\`[dataParser] Proses normalisasi selesai untuk ${platformId}\`);\n';
        code += '    console.log(\`[dataParser] Total item yang berhasil dinormalisasi: ${normalizedList.length}\`);\n';
        code += '    return normalizedList;\n';
        code += '}\n\n';
        code += 'module.exports = {\n';
        code += '    normalize' + platformUpper + 'Data,\n';
        code += '};\n';

        return code;
    }

    /**
     * Menghasilkan kode khusus untuk scrapeWorker.js
     */
    generateScrapeWorkerCode(actorConfig) {
        const { platformId, actorId, inputKey, inputType, displayName } = actorConfig;
        const platformUpper = platformId.charAt(0).toUpperCase() + platformId.slice(1);

        let code = '/**\n';
        code += ' * Kode khusus untuk scrapeWorker ' + displayName + ' (' + platformId + ')\n';
        code += ' * Dihasilkan otomatis dari konfigurasi aktor\n';
        code += ' */\n\n';
        code += 'const processor' + platformUpper + ' = async (job) => {\n';
        code += '    const { actorId, input, username, platformInfo } = job.data;\n';
        code += '    if (!username) throw new Error(\'Username diperlukan untuk memproses tugas.\');\n';
        code += '    console.log(\`[Worker] Memproses tugas ${job.id} untuk Aktor: ${actorId} oleh ${username}\`);\n\n';
        code += '    const actorsConfig = await getApifyConfig();\n';
        code += '    const actorConfig = actorsConfig.find(a => a.actorId === \'' + actorId + '\');\n\n';
        code += '    // Extract target name dari input\n';
        code += '    let targetName = \'data\';\n';
        code += '    if (actorConfig) {\n';
        code += '        const inputKey = \'' + inputKey + '\';\n';
        code += '        if (input[inputKey]) {\n';
        code += '            targetName = input[inputKey] || \'data\';\n';
        code += '        }\n';
        code += '    }\n\n';
        code += '    try {\n';
        code += '        if (!actorConfig) throw new Error(\`Konfigurasi untuk aktor ${actorId} tidak ditemukan.\`);\n\n';
        code += '        const formattedInput = JSON.parse(JSON.stringify(input));\n';
        code += '        const inputKey = \'' + inputKey + '\';\n\n';
        code += '        // Handle input type: ' + inputType + '\n';
        code += '        if (\'' + inputType + '\' === \'url\' && formattedInput[inputKey]) {\n';
        code += '            const rawValues = Array.isArray(formattedInput[inputKey]) ? formattedInput[inputKey] : [formattedInput[inputKey]];\n';
        code += '            const processedUrls = rawValues\n';
        code += '                .map(item => {\n';
        code += '                    if (typeof item === \'object\' && item !== null && typeof item.url === \'string\' && item.url.trim() !== \'\') {\n';
        code += '                        return { url: item.url.trim() };\n';
        code += '                    }\n';
        code += '                    if (typeof item === \'string\' && item.trim() !== \'\') {\n';
        code += '                        return { url: item.trim() };\n';
        code += '                    }\n';
        code += '                    return null;\n';
        code += '                })\n';
        code += '                .filter(Boolean);\n';
        code += '            formattedInput[inputKey] = processedUrls;\n';
        code += '        } else if (\'' + inputType + '\' === \'keyword\' && formattedInput[inputKey]) {\n';
        code += '            const rawValue = formattedInput[inputKey];\n';
        code += '            if (!Array.isArray(rawValue)) {\n';
        code += '                formattedInput[inputKey] = [rawValue];\n';
        code += '            }\n';
        code += '            formattedInput[inputKey] = formattedInput[inputKey].filter(item =>\n';
        code += '                typeof item === \'string\' && item.trim().length > 0\n';
        code += '            );\n';
        code += '        }\n\n';
        code += '        console.log(\`[Worker] Input yang diformat untuk Apify:\`, JSON.stringify(formattedInput, null, 2));\n\n';
        code += '        // Filter untuk platform ' + displayName + '\n';
        code += '        if (\'' + platformId + '\' === \'youtube\') {\n';
        code += '            delete formattedInput.startUrls;\n';
        code += '            delete formattedInput.subtitlesLanguage;\n';
        code += '            delete formattedInput.subtitlesFormat;\n';
        code += '        }\n\n';
        code += '        await job.log(\'Memulai Aktor Apify...\');\n';
        code += '        const run = await apifyService.startScrape(\'' + actorId + '\', formattedInput, actorConfig);\n';
        code += '        await job.updateData({ ...job.data, runId: run.id, datasetId: run.defaultDatasetId });\n';
        code += '        await job.log(\`Aktor berjalan dengan Run ID: ${run.id}\`);\n\n';
        code += '        let status;\n';
        code += '        do {\n';
        code += '            await new Promise(resolve => setTimeout(resolve, 10000));\n';
        code += '            const runDetails = await apifyService.getScrapeStatus(run.id);\n';
        code += '            status = runDetails.status;\n';
        code += '            const progressPercentage = job.progress?.percentage || 0;\n';
        code += '            const newPercentage = progressPercentage + 5 > 90 ? 90 : progressPercentage + 5;\n\n';
        code += '            const itemsFound = runDetails.stats.resultCount || 0;\n\n';
        code += '            await job.updateProgress({\n';
        code += '                percentage: newPercentage,\n';
        code += '                itemsFound: itemsFound\n';
        code += '            });\n';
        code += '            await job.log(\`Status Aktor: ${status}. Item ditemukan: ${itemsFound}\`);\n';
        code += '        } while (status !== \'SUCCEEDED\' && status !== \'FAILED\' && status !== \'ABORTED\');\n\n';
        code += '        if (status !== \'SUCCEEDED\') throw new Error(\`Proses scraping gagal dengan status: ${status}\`);\n\n';
        code += '        await job.updateProgress(95);\n';
        code += '        await job.log(\'Mengunduh hasil...\');\n\n';
        code += '        const rawResults = await apifyService.getScrapeResults(run.id);\n';
        code += '        console.log(\`[Worker] Raw results dari Apify untuk ${platformInfo.platformId}:\`, JSON.stringify(rawResults, null, 2));\n\n';
        code += '        const normalizedData = normalizeApifyData(rawResults, actorConfig, platformInfo.platformId);\n';
        code += '        console.log(\`[Worker] Normalized data:\`, JSON.stringify(normalizedData, null, 2));\n\n';
        code += '        const userOutputDir = path.join(BASE_OUTPUT_DIR, username);\n';
        code += '        await fsPromises.mkdir(userOutputDir, { recursive: true });\n\n';
        code += '        const timestamp = new Date();\n';
        code += '        const scrapeType = platformInfo.scrapeType || \'data\';\n';
        code += '        const filename = `' + platformId + '_${scrapeType}_${cleanFilename(targetName)}_${timestamp.toISOString().replace(/[:.]/g, \'-\')}.json`;\n';
        code += '        const outputPath = path.join(userOutputDir, filename);\n\n';
        code += '        await fsPromises.writeFile(outputPath, JSON.stringify(normalizedData, null, 2));\n';
        code += '        await job.updateProgress(100);\n';
        code += '        await job.log(\`Hasil berhasil disimpan di: ${outputPath}\`);\n\n';
        code += '        return {\n';
        code += '            fileName: filename,\n';
        code += '            timestamp: timestamp,\n';
        code += '            platform: \'' + displayName + '\',\n';
        code += '            target: targetName\n';
        code += '        };\n';
        code += '    } catch (error) {\n';
        code += '        console.error(\`[Worker] Error pada tugas ${job.id}:\`, error);\n';
        code += '        await job.log(\`Error: ${error.message}\`);\n';
        code += '        throw Object.assign(error, {\n';
        code += '            platform: \'' + displayName + '\',\n';
        code += '            target: targetName\n';
        code += '        });\n';
        code += '    }\n';
        code += '};\n\n';
        code += 'module.exports = {\n';
        code += '    processor' + platformUpper + ',\n';
        code += '};\n';

        return code;
    }

    /**
     * Menghasilkan kode khusus untuk ytdlpService.js
     */
    generateYtdlpServiceCode(actorConfig) {
        const { platformId, displayName } = actorConfig;
        const platformUpper = platformId.charAt(0).toUpperCase() + platformId.slice(1);

        let code = '/**\n';
        code += ' * Kode khusus untuk ytdlpService ' + displayName + ' (' + platformId + ')\n';
        code += ' * Dihasilkan otomatis dari konfigurasi aktor\n';
        code += ' */\n\n';
        code += 'const createTempCookieFile' + platformUpper + ' = (videoUrl) => {\n';
        code += '    console.log(\`Mencoba membuat file cookie temporer untuk ${videoUrl}\`);\n';
        code += '    if (!fs.existsSync(COOKIE_FILE_PATH)) {\n';
        code += '        console.warn(\`File cookie tidak ditemukan di: ${COOKIE_FILE_PATH}\`);\n';
        code += '        return null;\n';
        code += '    }\n';
        code += '    try {\n';
        code += '        const allCookies = JSON.parse(fs.readFileSync(COOKIE_FILE_PATH, \'utf-8\'));\n';
        code += '        let platform = \'' + platformId + '\';\n\n';
        code += '        console.log(\`Platform terdeteksi: ${platform}\`);\n\n';
        code += '        if (!platform) {\n';
        code += '            console.warn(\`Platform tidak dikenali untuk URL: ${videoUrl}\`);\n';
        code += '            return null;\n';
        code += '        }\n\n';
        code += '        let cookieData = null;\n\n';
        code += '        if (platform === \'douyin\') {\n';
        code += '            if (fs.existsSync(DOUYIN_COOKIE_FILE_PATH)) {\n';
        code += '                console.log(\`Menggunakan file cookie Douyin: ${DOUYIN_COOKIE_FILE_PATH}\`);\n';
        code += '                const tempCookiePath = path.join(DEFAULT_TEMP_DIR, \`cookie_${platform}_${Date.now()}.txt\`);\n';
        code += '                fs.copyFileSync(DOUYIN_COOKIE_FILE_PATH, tempCookiePath);\n';
        code += '                console.log(\`Membuat file cookie temporer untuk otentikasi Douyin: ${tempCookiePath}\`);\n';
        code += '                return tempCookiePath;\n';
        code += '            } else {\n';
        code += '                console.warn(\`File cookie Douyin tidak ditemukan di: ${DOUYIN_COOKIE_FILE_PATH}\`);\n';
        code += '                return null;\n';
        code += '            }\n';
        code += '        } else {\n';
        code += '            if (!allCookies[platform] || allCookies[platform].length === 0) {\n';
        code += '                console.warn(\`Tidak ada cookie yang ditemukan untuk platform ${platform}\`);\n';
        code += '                return null;\n';
        code += '            }\n\n';
        code += '            cookieData = allCookies[platform][0];\n';
        code += '            if (typeof cookieData === \'string\' && cookieData.trim()) {\n';
        code += '                console.log(\`Cookie data ditemukan untuk ${platform}\`);\n';
        code += '                const tempCookiePath = path.join(DEFAULT_TEMP_DIR, \`cookie_${platform}_${Date.now()}.txt\`);\n';
        code += '                fs.writeFileSync(tempCookiePath, cookieData);\n';
        code += '                console.log(\`Membuat file cookie temporer: ${tempCookiePath}\`);\n';
        code += '                return tempCookiePath;\n';
        code += '            } else {\n';
        code += '                console.warn(\`Format cookie tidak valid untuk platform ${platform}\`);\n';
        code += '                return null;\n';
        code += '            }\n';
        code += '        }\n';
        code += '    } catch (error) {\n';
        code += '        console.error(\'Gagal memproses file cookie:\', error);\n';
        code += '    }\n';
        code += '    return null;\n';
        code += '};\n\n';
        code += 'const downloadVideo' + platformUpper + ' = async (videoUrl, format = \'best\', outputDir = DEFAULT_TEMP_DIR) => {\n';
        code += '    const tempCookiePath = createTempCookieFile' + platformUpper + '(videoUrl);\n';
        code += '    const outputPath = path.join(outputDir, \`download-${Date.now()}-${Math.random().toString(36).substring(2, 8)}.mp4\`);\n';
        code += '    const args = [\'--merge-output-format\', \'mp4\', \'-o\', outputPath, videoUrl];\n\n';
        code += '    // Optimisasi khusus untuk ' + displayName + '\n';
        code += '    args.push(\'--sleep-requests\', \'5\');\n';
        code += '    args.push(\'--referer\', \'https://www.' + platformId + '.com/\');\n\n';
        code += '    if (tempCookiePath) {\n';
        code += '        args.push(\'--cookies\', tempCookiePath);\n';
        code += '        console.log(\`Menambahkan argumen cookie: --cookies ${tempCookiePath}\`);\n';
        code += '    }\n\n';
        code += '    const maxRetries = 3;\n';
        code += '    const retryDelay = 2000;\n\n';
        code += '    for (let i = 0; i < maxRetries; i++) {\n';
        code += '        try {\n';
        code += '            await runYtdlp(args, tempCookiePath);\n';
        code += '            if (fs.existsSync(outputPath)) {\n';
        code += '                return outputPath;\n';
        code += '            } else {\n';
        code += '                throw new Error(\'File output tidak ditemukan\');\n';
        code += '            }\n';
        code += '        } catch (error) {\n';
        code += '            console.error(\`Gagal mengunduh video (percobaan ${i + 1}/${maxRetries}):\`, error.message);\n';
        code += '            if (i === maxRetries - 1) {\n';
        code += '                cleanupFile(outputPath);\n';
        code += '                throw error;\n';
        code += '            }\n';
        code += '            await new Promise(res => setTimeout(res, retryDelay));\n';
        code += '        }\n';
        code += '    }\n';
        code += '};\n\n';
        code += 'module.exports = {\n';
        code += '    createTempCookieFile' + platformUpper + ',\n';
        code += '    downloadVideo' + platformUpper + ',\n';
        code += '};\n';

        return code;
    }

    /**
     * Menghasilkan kode khusus untuk DownloaderPage.jsx
     */
    generateDownloaderPageCode(actorConfig) {
        const { platformId, displayName, mapping } = actorConfig;
        const platformUpper = platformId.charAt(0).toUpperCase() + platformId.slice(1);

        let visibleColumnsCode = '';
        if (mapping) {
            visibleColumnsCode = '\n            const newVisibleColumns = {\n';
            visibleColumnsCode += '                duration: !!' + JSON.stringify(mapping.duration) + ',\n';
            visibleColumnsCode += '                title: !!' + JSON.stringify(mapping.title) + ',\n';
            visibleColumnsCode += '                author: !!' + JSON.stringify(mapping.author) + ',\n';
            visibleColumnsCode += '                plays_likes: !!(' + JSON.stringify(mapping.play_count) + ' || ' + JSON.stringify(mapping.like_count) + '),\n';
            visibleColumnsCode += '                file_size: true,\n';
            visibleColumnsCode += '                thumbnail: !!' + JSON.stringify(mapping.thumbnail) + ',\n';
            visibleColumnsCode += '            };\n';
            visibleColumnsCode += '            setVisibleColumns(newVisibleColumns);';
        }

        let code = '/**\n';
        code += ' * Kode khusus untuk DownloaderPage ' + displayName + ' (' + platformId + ')\n';
        code += ' * Dihasilkan otomatis dari konfigurasi aktor\n';
        code += ' */\n\n';
        code += '// Mapping khusus untuk ' + displayName + '\n';
        code += 'const map' + platformUpper + 'Data = (rawItems) => {\n';
        code += '    return rawItems.map(item => {\n';
        code += '        const newItem = {\n';
        code += '            id: item.id,\n';
        code += '            platform: item.platform,\n';
        code += '        };\n\n';
        code += '        // Gunakan pemetaan dari aktor\n';
        code += '        newItem.url = getNestedValue(item, ' + JSON.stringify(mapping.url) + ') || item.url;\n';
        code += '        newItem.duration = getNestedValue(item, ' + JSON.stringify(mapping.duration) + ');\n';
        code += '        newItem.title = getNestedValue(item, ' + JSON.stringify(mapping.title) + ') || item.desc || \`Item ${item.id}\`;\n';
        code += '        newItem.author = getNestedValue(item, ' + JSON.stringify(mapping.author) + ') || \'N/A\';\n\n';
        code += '        const plays = getNestedValue(item, ' + JSON.stringify(mapping.play_count) + ');\n';
        code += '        const likes = getNestedValue(item, ' + JSON.stringify(mapping.like_count) + ');\n';
        code += '        newItem.play_count = plays || 0;\n';
        code += '        newItem.like_count = likes || 0;\n\n';
        code += '        newItem.thumbnail = getNestedValue(item, ' + JSON.stringify(mapping.thumbnail) + ') || item.thumbnail;\n\n';
        code += '        const rawDuration = getNestedValue(item, ' + JSON.stringify(mapping.duration) + ');\n';
        code += '        const durationFormat = ' + JSON.stringify(mapping.duration_format) + ' || \'seconds\';\n';
        code += '        newItem.duration = formatDuration(rawDuration, durationFormat);\n\n';
        code += '        newItem.raw = item;\n\n';
        code += '        return newItem;\n';
        code += '    });\n';
        code += '};\n\n';
        code += '// Set visible columns untuk ' + displayName + '\n';
        code += visibleColumnsCode + '\n\n';
        code += 'module.exports = {\n';
        code += '    map' + platformUpper + 'Data,\n';
        code += '};\n';

        return code;
    }

    /**
     * Menghasilkan kode khusus untuk previewVideo (mediaController.js)
     */
    generatePreviewCode(actorConfig) {
        const { platformId, displayName, previewSpecific } = actorConfig;
        const platformUpper = platformId.charAt(0).toUpperCase() + platformId.slice(1);

        let code = '/**\n';
        code += ' * Kode khusus untuk previewVideo ' + displayName + ' (' + platformId + ')\n';
        code += ' * Dihasilkan otomatis dari konfigurasi aktor\n';
        code += ' */\n\n';
        code += 'const previewFormat' + platformUpper + ' = \'' + (previewSpecific?.format || 'bestvideo[height<=720]+bestaudio/best') + '\';\n';
        code += 'const maxPreviewDuration' + platformUpper + ' = ' + (previewSpecific?.maxDuration || 30) + ';\n';
        code += 'const previewEnabled' + platformUpper + ' = ' + (previewSpecific?.enabled !== false ? 'true' : 'false') + ';\n\n';
        code += '// Implementasi preview khusus untuk ' + displayName + '\n';
        code += 'if (previewEnabled' + platformUpper + ') {\n';
        code += '    console.log(`Preview ' + displayName + ' menggunakan format: ${previewFormat' + platformUpper + '}`);\n';
        code += '    // Durasi maksimal: ${maxPreviewDuration' + platformUpper + '} detik\n';
        code += '}\n\n';

        return code;
    }

    /**
     * Menghasilkan kode khusus untuk VideoList.jsx
     */
    generateVideoListCode(actorConfig) {
        const { platformId, displayName } = actorConfig;
        const platformUpper = platformId.charAt(0).toUpperCase() + platformId.slice(1);

        let code = '/**\n';
        code += ' * Kode khusus untuk VideoList ' + displayName + ' (' + platformId + ')\n';
        code += ' * Dihasilkan otomatis dari konfigurasi aktor\n';
        code += ' */\n\n';
        code += '// Komponen khusus untuk ' + displayName + '\n';
        code += 'const VideoList' + platformUpper + ' = ({ items, loading, error, onPreview, onSelectionChange, loadingPreviewId, downloadedIds, visibleColumns }) => {\n';
        code += '    // Logika khusus untuk rendering ' + displayName + '\n\n';
        code += '    const defaultColumns' + platformId + ' = {\n';
        code += '        duration: true,\n';
        code += '        title: true,\n';
        code += '        author: true,\n';
        code += '        plays_likes: true,\n';
        code += '        file_size: true,\n';
        code += '        thumbnail: true,\n';
        code += '    };\n\n';
        code += '    const columns = visibleColumns || defaultColumns' + platformId + ';\n\n';
        code += '    return (\n';
        code += '        <div className="video-list-' + platformId + '">\n';
        code += '            <h3>Menampilkan item ' + displayName + '</h3>\n';
        code += '            {/* Implementasi khusus untuk ' + displayName + ' */}\n';
        code += '        </div>\n';
        code += '    );\n';
        code += '};\n\n';
        code += 'module.exports = {\n';
        code += '    VideoList' + platformUpper + ',\n';
        code += '};\n';

        return code;
    }

    // Template getters (placeholders)
    getDataParserTemplate() { return ''; }
    getScrapeWorkerTemplate() { return ''; }
    getYtdlpServiceTemplate() { return ''; }
    getDownloaderPageTemplate() { return ''; }
    getVideoListTemplate() { return ''; }
}

module.exports = CodeGenerator;