const { Worker } = require('bullmq');
const path = require('path');
const fsPromises = require('fs/promises');
const fs = require('fs');
const { PrismaClient } = require('@prisma/client');
const { connection } = require('../config/queue');
const apifyService = require('../services/apifyService');
const ytdlpService = require('../services/ytdlpService');
const { normalizeApifyData, cleanFilename, getNestedValue } = require('../services/dataParser');
const notificationService = require('../services/notificationService');

const prisma = new PrismaClient();
const APIFY_CONFIG_PATH = path.join(__dirname, '../config/apify_config.json');
const BASE_OUTPUT_DIR = path.join(__dirname, '../../', 'data');

// Configuration-driven settings
const CONFIG = {
    maxConcurrency: 3,
    retryAttempts: 3,
    retryDelay: 5000,
    timeout: 300000,
    outputDirectory: 'data',
    fileNamingPattern: '{platform}_{target}_{timestamp}',
    logLevel: 'info',
    enableProgressTracking: true,
    enableFileValidation: true,
    enableDataNormalization: true,
    supportedFormats: ['json', 'csv', 'xml'],
    defaultFormat: 'json',
    chunkSize: 1000,
    memoryLimit: '512MB',
    rateLimiting: {
        requestsPerMinute: 60,
        burstLimit: 10
    },
    inputValidation: {
        allowEmptyInput: false,
        maxInputLength: 10000,
        sanitizeInput: true,
        allowedCharacters: 'a-zA-Z0-9_\\-\\.\\s'
    },
    dataProcessing: {
        normalizeData: true,
        cleanFilenames: true,
        extractMetadata: true,
        validateUrls: true,
        removeDuplicates: true
    },
    errorHandling: {
        continueOnError: false,
        logErrors: true,
        savePartialResults: true,
        retryOnFailure: true
    },
    monitoring: {
        trackProgress: true,
        logPerformance: true,
        alertOnFailure: true,
        generateReports: true
    }
};

async function getApifyConfig() {
    try {
        const data = await fsPromises.readFile(APIFY_CONFIG_PATH, 'utf-8');
        const config = JSON.parse(data);
        return config.actors || [];
    } catch (error) {
        console.error('Gagal membaca atau parsing apify_config.json:', error);
        return [];
    }
}

// Configuration-driven input validation
function validateInput(input, actorConfig) {
    if (!input) {
        throw new Error('Input tidak boleh kosong');
    }

    const inputKey = actorConfig.inputKey;
    const inputValue = input[inputKey];

    if (!inputValue) {
        throw new Error(`Input untuk ${inputKey} diperlukan`);
    }

    // Validate based on inputType from configuration
    const inputType = actorConfig.inputType;
    switch (inputType) {
        case 'keyword':
            if (Array.isArray(inputValue)) {
                if (inputValue.length === 0) {
                    throw new Error('Keyword array tidak boleh kosong');
                }
                inputValue.forEach((keyword, index) => {
                    if (typeof keyword !== 'string' || keyword.trim().length === 0) {
                        throw new Error(`Keyword pada index ${index} tidak valid`);
                    }
                });
            } else if (typeof inputValue === 'string') {
                if (inputValue.trim().length === 0) {
                    throw new Error('Keyword tidak boleh kosong');
                }
            }
            break;
        case 'string':
            if (typeof inputValue !== 'string' || inputValue.trim().length === 0) {
                throw new Error('Input string tidak valid');
            }
            break;
        case 'url':
            if (Array.isArray(inputValue)) {
                inputValue.forEach((url, index) => {
                    if (typeof url !== 'string' || !url.match(/^https?:\/\//)) {
                        throw new Error(`URL pada index ${index} tidak valid`);
                    }
                });
            } else if (typeof inputValue === 'string') {
                if (!inputValue.match(/^https?:\/\//)) {
                    throw new Error('URL tidak valid');
                }
            }
            break;
        case 'any':
            // Accept any input format
            break;
        default:
            throw new Error(`Tipe input ${inputType} tidak didukung`);
    }

    return true;
}

// Configuration-driven input processing
function processInput(input, actorConfig) {
    const processedInput = JSON.parse(JSON.stringify(input));
    const inputKey = actorConfig.inputKey;
    const inputType = actorConfig.inputType;

    if (!processedInput[inputKey]) {
        return processedInput;
    }

    switch (inputType) {
        case 'keyword':
            // Ensure keywords are in array format
            if (!Array.isArray(processedInput[inputKey])) {
                processedInput[inputKey] = [processedInput[inputKey]];
            }
            // Filter and clean keywords
            processedInput[inputKey] = processedInput[inputKey]
                .filter(item => typeof item === 'string' && item.trim().length > 0)
                .map(item => item.trim());
            break;

        case 'url':
            // Process URLs into proper format
            const rawUrls = Array.isArray(processedInput[inputKey])
                ? processedInput[inputKey]
                : [processedInput[inputKey]];

            processedInput[inputKey] = rawUrls
                .map(item => {
                    if (typeof item === 'object' && item !== null && item.url) {
                        return { url: item.url.trim() };
                    }
                    if (typeof item === 'string' && item.trim()) {
                        return { url: item.trim() };
                    }
                    return null;
                })
                .filter(Boolean);
            break;

        case 'string':
            // Keep as string but ensure it's clean
            processedInput[inputKey] = String(processedInput[inputKey]).trim();
            break;

        case 'any':
            // Auto-detect and process
            const rawValue = processedInput[inputKey];
            if (Array.isArray(rawValue)) {
                const hasUrls = rawValue.some(item =>
                    typeof item === 'string' && item.match(/^https?:\/\//)
                );

                if (hasUrls) {
                    processedInput[inputKey] = rawValue
                        .map(item => {
                            if (typeof item === 'string' && item.match(/^https?:\/\//)) {
                                return { url: item.trim() };
                            }
                            return null;
                        })
                        .filter(Boolean);
                } else {
                    processedInput[inputKey] = rawValue.filter(item =>
                        typeof item === 'string' && item.trim().length > 0
                    );
                }
            } else if (typeof rawValue === 'string') {
                if (rawValue.match(/^https?:\/\//)) {
                    processedInput[inputKey] = [{ url: rawValue.trim() }];
                } else {
                    processedInput[inputKey] = [rawValue.trim()];
                }
            }
            break;
    }

    return processedInput;
}

// Configuration-driven data processing
function processScrapedData(rawData, actorConfig, platformId) {
    if (!CONFIG.dataProcessing.normalizeData) {
        return rawData;
    }

    return normalizeApifyData(rawData, actorConfig, platformId);
}

// Configuration-driven file naming
function generateFileName(actorConfig, targetName, timestamp) {
    const pattern = CONFIG.fileNamingPattern;
    return pattern
        .replace('{platform}', actorConfig.platformId)
        .replace('{target}', cleanFilename(targetName))
        .replace('{timestamp}', timestamp.toISOString().replace(/[:.]/g, '-'))
        .replace('{displayName}', actorConfig.displayName.replace(/\s+/g, '_'));
}

// Configuration-driven error handling
async function handleError(error, job, actorConfig) {
    console.error(`[Worker] Error pada tugas ${job.id}:`, error);

    if (CONFIG.errorHandling.logErrors) {
        await job.log(`Error: ${error.message}`);
    }

    if (CONFIG.errorHandling.savePartialResults) {
        // Save partial results if available
        const partialData = job.progress?.partialData;
        if (partialData) {
            // Save partial results logic here
        }
    }

    if (CONFIG.errorHandling.retryOnFailure && job.attemptsMade < CONFIG.retryAttempts) {
        throw error; // Will trigger retry
    }

    throw Object.assign(error, {
        platform: actorConfig?.displayName || 'unknown',
        target: job.data?.input?.target || 'unknown'
    });
}

// Configuration-driven output format conversion
function convertToCSV(data) {
    if (!Array.isArray(data) || data.length === 0) {
        return '';
    }

    const headers = Object.keys(data[0]);
    const csvRows = [];

    // Add headers
    csvRows.push(headers.join(','));

    // Add data rows
    data.forEach(row => {
        const values = headers.map(header => {
            const value = row[header];
            if (value === null || value === undefined) {
                return '';
            }
            // Escape commas and quotes in CSV
            const stringValue = String(value);
            if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
                return `"${stringValue.replace(/"/g, '""')}"`;
            }
            return stringValue;
        });
        csvRows.push(values.join(','));
    });

    return csvRows.join('\n');
}

function convertToXML(data) {
    if (!Array.isArray(data) || data.length === 0) {
        return '<?xml version="1.0" encoding="UTF-8"?><items></items>';
    }

    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<items>\n';

    data.forEach((item, index) => {
        xml += `  <item id="${index + 1}">\n`;
        Object.keys(item).forEach(key => {
            const value = item[key];
            if (value !== null && value !== undefined) {
                const safeValue = String(value).replace(/[<>&"']/g, (match) => {
                    const entities = {
                        '<': '&lt;',
                        '>': '&gt;',
                        '&': '&amp;',
                        '"': '&quot;',
                        "'": '&#39;'
                    };
                    return entities[match];
                });
                xml += `    <${key}>${safeValue}</${key}>\n`;
            }
        });
        xml += '  </item>\n';
    });

    xml += '</items>';
    return xml;
}

// Configuration-driven data validation
function validateScrapedData(data, actorConfig) {
    if (!CONFIG.enableFileValidation) {
        return true;
    }

    if (!Array.isArray(data)) {
        throw new Error('Data harus berupa array');
    }

    if (data.length === 0) {
        console.warn('Warning: Tidak ada data yang ditemukan');
        return true;
    }

    // Validate data structure based on mapping configuration
    const requiredFields = Object.keys(actorConfig.mapping).filter(key => {
        const mapping = actorConfig.mapping[key];
        return mapping && mapping.trim().length > 0;
    });

    let validItems = 0;
    let invalidItems = 0;

    data.forEach((item, index) => {
        let isValid = true;
        requiredFields.forEach(field => {
            const mapping = actorConfig.mapping[field];
            const value = getNestedValue(item, mapping);

            if (value === null || value === undefined || value === '') {
                isValid = false;
            }
        });

        if (isValid) {
            validItems++;
        } else {
            invalidItems++;
        }
    });

    return true;
}

// Configuration-driven processor function
const processor = async (job) => {
    try {
        const { username, input, platformInfo } = job.data;
        const platformId = platformInfo.platformId;

        // Get actor configuration
        const actors = await getApifyConfig();
        const actorConfig = actors.find(a => a.platformId === platformId);

        if (!actorConfig) {
            throw new Error(`Konfigurasi actor untuk platform ${platformId} tidak ditemukan`);
        }

        // Validate input
        validateInput(input, actorConfig);

        // Process input
        let processedInput = processInput(input, actorConfig);

        // Convert option fields to correct types based on config
        if (actorConfig.options) {
            Object.keys(actorConfig.options).forEach(optionKey => {
                const optionConfig = actorConfig.options[optionKey];
                if (processedInput[optionKey] !== undefined && optionConfig.type) {
                    if (optionConfig.type === 'Number') {
                        processedInput[optionKey] = Number(processedInput[optionKey]);
                    } else if (optionConfig.type === 'Boolean') {
                        processedInput[optionKey] = Boolean(processedInput[optionKey]);
                    } else if (optionConfig.type === 'String') {
                        processedInput[optionKey] = String(processedInput[optionKey]);
                    }
                }
            });
        }

        // Start scrape
        const run = await apifyService.startScrape(actorConfig.actorId, processedInput);

        // Monitor status with configuration-driven interval
        let status = 'RUNNING';
        const monitoringInterval = CONFIG.retryDelay;

        do {
            await new Promise(resolve => setTimeout(resolve, monitoringInterval));
            const runDetails = await apifyService.getScrapeStatus(run.id);
            status = runDetails.status;

            if (CONFIG.monitoring.trackProgress) {
                const progressPercentage = job.progress?.percentage || 0;
                const newPercentage = progressPercentage + 5 > 90 ? 90 : progressPercentage + 5;

                const itemsFound = runDetails.stats.resultCount || 0;

                await job.updateProgress({
                    percentage: newPercentage,
                    itemsFound: itemsFound
                });

                await job.log(`Status Aktor: ${status}. Durasi: ${runDetails.stats.runTimeSecs}s. Item ditemukan: ${itemsFound}`);
            }
        } while (status !== 'SUCCEEDED' && status !== 'FAILED' && status !== 'ABORTED');

        if (status !== 'SUCCEEDED') {
            throw new Error(`Proses scraping gagal dengan status: ${status}`);
        }

        await job.updateProgress(95);

        if (CONFIG.monitoring.trackProgress) {
            await job.log('Mengunduh hasil...');
        }

        const scrapeResults = await apifyService.getScrapeResults(run.id);
        const { itemsPublicUrl, items: rawResults } = scrapeResults;

        console.log(`[Worker] Raw results dari Apify untuk ${platformId}:`, JSON.stringify(rawResults, null, 2));
        console.log(`[Worker] Jumlah raw results: ${rawResults.length}`);
        console.log(`[Worker] Items Public URL: ${itemsPublicUrl}`);

        // Configuration-driven data processing
        const normalizedData = processScrapedData(rawResults, actorConfig, platformId);

        console.log(`[Worker] Normalized data untuk ${platformId}:`, JSON.stringify(normalizedData, null, 2));
        console.log(`[Worker] Jumlah normalized data: ${normalizedData.length}`);

        // Configuration-driven file output
        const userOutputDir = path.join(BASE_OUTPUT_DIR, username);
        await fsPromises.mkdir(userOutputDir, { recursive: true });

        const timestamp = new Date();
        let targetName = input.target;
        if (!targetName) {
            // Try to extract from keywords for better naming
            if (input.keywords && Array.isArray(input.keywords) && input.keywords.length > 0) {
                targetName = input.keywords.join('_').substring(0, 50);
            } else if (input.keywords && typeof input.keywords === 'string') {
                targetName = input.keywords.substring(0, 50);
            } else {
                targetName = 'unknown';
            }
        }
        const filename = generateFileName(actorConfig, targetName, timestamp) + '.json';
        const outputPath = path.join(userOutputDir, filename);

        // Apply output settings from configuration
        let outputData = normalizedData;
        if (actorConfig.outputSettings) {
            if (typeof actorConfig.outputSettings.includeRawData === 'boolean' && !actorConfig.outputSettings.includeRawData) {
                // Remove raw data if configured
                outputData = normalizedData.map(item => {
                    const { raw, ...cleanItem } = item;
                    return cleanItem;
                });
            }

            if (actorConfig.outputSettings.compressOutput) {
                // Apply compression if configured
                outputData = JSON.stringify(outputData);
                // Compression logic here
            }
        }

        // Save with configuration-driven format
        const outputFormat = CONFIG.defaultFormat;
        let finalOutput = outputData;

        if (outputFormat === 'json') {
            finalOutput = JSON.stringify(outputData, null, 2);
        } else if (outputFormat === 'csv') {
            // CSV conversion logic
            finalOutput = convertToCSV(outputData);
        } else if (outputFormat === 'xml') {
            // XML conversion logic
            finalOutput = convertToXML(outputData);
        }

        await fsPromises.writeFile(outputPath, finalOutput);
        await job.updateProgress(100);

        if (CONFIG.monitoring.trackProgress) {
            await job.log(`Hasil berhasil disimpan di: ${outputPath}`);
        }

        return {
            fileName: filename,
            timestamp: timestamp,
            platform: actorConfig.displayName,
            target: targetName,
            format: outputFormat,
            itemsCount: normalizedData.length
        };
    } catch (error) {
        await handleError(error, job, actorConfig);
    }
};

const scrapeWorker = new Worker('scrape-tasks', processor, {
    connection,
    concurrency: 3,
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 500 },
});

console.log('Scrape worker berjalan dan siap menerima tugas...');

scrapeWorker.on('completed', async (job, result) => {
    console.log(`[Worker] Tugas ${job.id} selesai.`);
    const user = await prisma.user.findUnique({ where: { username: job.data.username } });
    if (user) {
        await prisma.scrapeHistory.create({
            data: {
                jobId: job.id.toString(),
                status: 'completed',
                platform: result.platform,
                target: result.target,
                resultFileName: result.fileName,
                userId: user.id,
            }
        });
        await notificationService.createNotification(
            user.id,
            'scrape_success',
            `Scraping untuk ${result.platform} (${result.target}) berhasil diselesaikan.`,
            job.id.toString(),
            'ScrapeHistory'
        );
    }
});

scrapeWorker.on('failed', async (job, err) => {
    console.error(`[Worker] Tugas ${job.id} gagal dengan error: ${err.message}`);
    const user = await prisma.user.findUnique({ where: { username: job.data.username } });
    if (user) {
        await prisma.scrapeHistory.create({
            data: {
                jobId: job.id.toString(),
                status: 'failed',
                platform: err.platform || 'unknown',
                target: err.target || 'unknown',
                userId: user.id,
            }
        });
        await notificationService.createNotification(
            user.id,
            'scrape_failed',
            `Scraping untuk ${err.platform || 'unknown'} (${err.target || 'unknown'}) gagal: ${err.message}`,
            job.id.toString(),
            'ScrapeHistory'
        );
    }
});
