const { ApifyClient } = require('apify-client');
const axios = require('axios');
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

const getScrapeResults = async (runId) => {
  try {
    const client = await getApiClient();

    // Dapatkan info run untuk mendapatkan defaultDatasetId
    const run = await client.run(runId).get();
    if (run.status !== 'SUCCEEDED') {
      throw new Error(`Run belum selesai. Status: ${run.status}`);
    }

    const defaultDatasetId = run.defaultDatasetId;
    console.log(`Default Dataset ID: ${defaultDatasetId}`);

    // Dapatkan info dataset untuk mendapatkan itemsPublicUrl
    const dataset = await client.dataset(defaultDatasetId).get();
    const itemsPublicUrl = dataset.itemsPublicUrl;
    console.log(`Items Public URL: ${itemsPublicUrl}`);

    // Fetch data dari itemsPublicUrl
    const response = await axios.get(itemsPublicUrl);
    const items = response.data;
    console.log(`Berhasil mengambil ${items.length} item dari itemsPublicUrl`);

    // Return object dengan itemsPublicUrl untuk mapping konsisten
    return {
      itemsPublicUrl,
      items
    };
  } catch (error) {
    console.error(`Gagal mengambil hasil dari Run ID ${runId}:`, error);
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