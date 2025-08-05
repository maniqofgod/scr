const { ApifyClient } = require('apify-client');
const prisma = require('../config/db');

/**
 * Mengambil kunci API Apify yang aktif dari database dan menginisialisasi klien.
 * @returns {Promise<ApifyClient>} Instance dari ApifyClient yang sudah terotentikasi.
 */
const getApiClient = async () => {
  const activeKey = await prisma.apifyApiKey.findFirst({
    where: { isActive: true },
  });

  if (!activeKey) {
    throw new Error('Tidak ada kunci API Apify yang aktif ditemukan di database.');
  }

  return new ApifyClient({ token: activeKey.key });
};

const startScrape = async (actorId, input) => {
  console.log(`Memulai Aktor Apify: ${actorId}`);
  
  try {
    const client = await getApiClient();
    const run = await client.actor(actorId).start(input);
    console.log(`Aktor berhasil dimulai. Run ID: ${run.id}`);
    return run;
  } catch (error) {
    console.error('Gagal memulai Aktor Apify:', error);
    throw new Error('Gagal memulai proses scraping di Apify.');
  }
};

const getScrapeStatus = async (runId) => {
  try {
    const client = await getApiClient();
    const run = await client.run(runId).get();
    return run;
  } catch (error) {
    console.error(`Gagal mendapatkan status untuk Run ID ${runId}:`, error);
    throw new Error('Gagal memeriksa status proses scraping.');
  }
};

const getScrapeResults = async (datasetId) => {
  try {
    const client = await getApiClient();
    const { items } = await client.dataset(datasetId).listItems();
    return items;
  } catch (error) {
    console.error(`Gagal mengambil hasil dari Dataset ID ${datasetId}:`, error);
    throw new Error('Gagal mengambil hasil scraping.');
  }
};

const cancelScrape = async (runId) => {
    try {
        const client = await getApiClient();
        const run = await client.run(runId).abort();
        console.log(`Proses scraping dengan Run ID ${runId} berhasil dibatalkan.`);
        return run;
    } catch (error) {
        console.error(`Gagal membatalkan Run ID ${runId}:`, error);
        throw new Error('Gagal membatalkan proses scraping.');
    }
};

const getAvailableActors = async () => {
  try {
    const client = await getApiClient();
    const actorList = await client.actors().list();
    console.log(`Berhasil mengambil ${actorList.items.length} aktor dari Apify.`);
    return actorList.items;
  } catch (error) {
    console.error('Gagal mengambil daftar aktor dari Apify:', error);
    throw new Error('Gagal mengambil daftar aktor dari Apify.');
  }
};

const validateApifyKey = async (key) => {
  if (!key) return false;
  try {
    const testClient = new ApifyClient({ token: key });
    const user = await testClient.user('me').get();
    return !!user;
  } catch (error) {
    console.error('Validasi kunci Apify gagal:', error.message);
    return false;
  }
};

module.exports = {
  startScrape,
  getScrapeStatus,
  getScrapeResults,
  cancelScrape,
  getAvailableActors,
  validateApifyKey,
};