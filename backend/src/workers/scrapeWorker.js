const { Worker } = require('bullmq');
const path = require('path');
const fs = require('fs/promises');
const { PrismaClient } = require('@prisma/client');
const { connection } = require('../config/queue');
const apifyService = require('../services/apifyService');
const { normalizeApifyData, cleanFilename } = require('../services/dataParser');

const prisma = new PrismaClient();
const APIFY_CONFIG_PATH = path.join(__dirname, '../config/apify_config.json');
const BASE_OUTPUT_DIR = path.join(__dirname, '../../', 'data');

async function getApifyConfig() {
    try {
        const data = await fs.readFile(APIFY_CONFIG_PATH, 'utf-8');
        return JSON.parse(data).actors || [];
    } catch (error) {
        console.error('Gagal membaca atau parsing apify_config.json:', error);
        return [];
    }
}

const processor = async (job) => {
    const { actorId, input, username, platformInfo } = job.data;
    if (!username) throw new Error('Username diperlukan untuk memproses tugas.');
    console.log(`[Worker] Memproses tugas ${job.id} untuk Aktor: ${actorId} oleh ${username}`);

    const actorsConfig = await getApifyConfig();
    const actorConfig = actorsConfig.find(a => a.actorId === actorId);
    const urlFromInput = (input.startUrls?.[0]?.url || input.startUrls?.[0]);
    const targetName = urlFromInput || input.searchQueries?.[0] || input.directUrls?.[0] || input.hashtags?.[0] || input.profiles?.[0] || 'data';
    
    try {
        if (!actorConfig) throw new Error(`Konfigurasi untuk aktor ${actorId} tidak ditemukan.`);
        
        const formattedInput = JSON.parse(JSON.stringify(input));
        const inputKey = actorConfig.inputKey;

        if (actorConfig.inputType === 'url' && formattedInput[inputKey]) {
            const rawValues = Array.isArray(formattedInput[inputKey]) ? formattedInput[inputKey] : [formattedInput[inputKey]];
            const processedUrls = rawValues
                .map(item => {
                    if (typeof item === 'object' && item !== null && typeof item.url === 'string' && item.url.trim() !== '') {
                        return { url: item.url.trim() };
                    }
                    if (typeof item === 'string' && item.trim() !== '') {
                        return { url: item.trim() };
                    }
                    return null;
                })
                .filter(Boolean);
            formattedInput[inputKey] = processedUrls;
        }

        console.log(`[Worker] Input yang diformat untuk Apify: ${JSON.stringify(formattedInput, null, 2)}`);

        await job.log('Memulai Aktor Apify...');
        const run = await apifyService.startScrape(actorId, formattedInput, actorConfig);
        await job.updateData({ ...job.data, runId: run.id, datasetId: run.defaultDatasetId });
        await job.log(`Aktor berjalan dengan Run ID: ${run.id}`);

        let status;
        do {
            await new Promise(resolve => setTimeout(resolve, 10000));
            const runDetails = await apifyService.getScrapeStatus(run.id);
            status = runDetails.status;
            const progressPercentage = job.progress?.percentage || 0;
            const newPercentage = progressPercentage + 5 > 90 ? 90 : progressPercentage + 5;
            
            const itemsFound = runDetails.stats.resultCount || 0;

            await job.updateProgress({
                percentage: newPercentage,
                itemsFound: itemsFound
            });
            await job.log(`Status Aktor: ${status}. Durasi: ${runDetails.stats.runTimeSecs}s. Item ditemukan: ${itemsFound}`);
        } while (status !== 'SUCCEEDED' && status !== 'FAILED' && status !== 'ABORTED');

        if (status !== 'SUCCEEDED') throw new Error(`Proses scraping gagal dengan status: ${status}`);

        await job.updateProgress(95);
        await job.log('Mengunduh hasil...');
        const rawResults = await apifyService.getScrapeResults(run.defaultDatasetId);
        const normalizedData = normalizeApifyData(rawResults, actorConfig, platformInfo.platformId);

        const userOutputDir = path.join(BASE_OUTPUT_DIR, username);
        await fs.mkdir(userOutputDir, { recursive: true });
        
        const timestamp = new Date();
        const scrapeType = platformInfo.scrapeType || 'data';
        const filename = `${platformInfo.platformId}_${scrapeType}_${cleanFilename(targetName)}_${timestamp.toISOString().replace(/[:.]/g, '-')}.json`;
        const outputPath = path.join(userOutputDir, filename);
        
        await fs.writeFile(outputPath, JSON.stringify(normalizedData, null, 2));
        await job.updateProgress(100);
        await job.log(`Hasil berhasil disimpan di: ${outputPath}`);

        return { 
            fileName: filename, 
            timestamp: timestamp,
            platform: platformInfo.displayName, 
            target: targetName 
        };
    } catch (error) {
        console.error(`[Worker] Error pada tugas ${job.id}:`, error);
        await job.log(`Error: ${error.message}`);
        throw Object.assign(error, { 
            platform: actorConfig?.displayName || 'unknown', 
            target: targetName
        });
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
    }
});