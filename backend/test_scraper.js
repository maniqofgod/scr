const axios = require('axios');

async function testScraper() {
  try {
    console.log('Testing scraper API...');

    // Test get config
    console.log('1. Testing /api/scrape/config...');
    const configResponse = await axios.get('http://localhost:3000/api/scrape/config', {
      headers: {
        // Tambahkan auth header jika diperlukan
        // Authorization: 'Bearer YOUR_TOKEN'
      }
    });
    console.log('Config response:', configResponse.data);

    // Test start scraping dengan YouTube search
    console.log('2. Testing /api/scrape/start with YouTube search...');
    const startResponse = await axios.post('http://localhost:3000/api/scrape/start', {
      actorId: 'h7sDV53CddomktSi5', // YouTube search actor
      input: {
        searchQueries: ['cat videos']
      },
      platformInfo: {
        platformId: 'Youtubesearch',
        displayName: 'YouTube Search'
      }
    }, {
      headers: {
        // Authorization: 'Bearer YOUR_TOKEN'
      }
    });
    console.log('Start scraping response:', startResponse.data);

    const taskId = startResponse.data.taskId;
    console.log(`Task ID: ${taskId}`);

    // Wait a bit then check status
    console.log('3. Waiting 5 seconds then checking status...');
    await new Promise(resolve => setTimeout(resolve, 5000));

    const statusResponse = await axios.get(`http://localhost:3000/api/scrape/status/${taskId}`, {
      headers: {
        // Authorization: 'Bearer YOUR_TOKEN'
      }
    });
    console.log('Status response:', JSON.stringify(statusResponse.data, null, 2));

  } catch (error) {
    console.error('Test failed:', error.response ? error.response.data : error.message);
  }
}

testScraper();