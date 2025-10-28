const { processUpload } = require('./controllers/youtubeController');

class YouTubeScheduler {
  constructor() {
    this.isRunning = false;
  }

  async processUpload(video) {
    try {
      // Get io instance from server.js
      const { io } = require('./server');

      // Call the processUpload function from youtubeController
      await processUpload(video, io);
    } catch (error) {
      console.error('Scheduler processUpload error:', error);
      throw error;
    }
  }

  start() {
    console.log('YouTube Scheduler started');
    this.isRunning = true;
    // Add any scheduling logic here if needed for future use
  }

  stop() {
    console.log('YouTube Scheduler stopped');
    this.isRunning = false;
  }
}

module.exports = YouTubeScheduler;