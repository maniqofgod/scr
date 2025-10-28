const { downloadVideo } = require('./backend/src/services/ytdlpService.js');

(async () => {
  try {
    console.log('Testing improved download logic with YouTube Shorts...');
    console.log('URL: https://www.youtube.com/shorts/WayXGUeYASM');

    const result = await downloadVideo('https://www.youtube.com/shorts/WayXGUeYASM', 'best');
    console.log('Download successful! File saved to:', result);
  } catch (error) {
    console.log('Download failed with error:', error.message);
    console.log('This is expected if the video is truly unavailable.');
  }
})();
