const express = require('express');
const multer = require('multer');
const path = require('path');
const { requireAuth } = require('../middleware/auth');
const { downloadVideo, downloadAudio } = require('../services/ytdlpService');
const {
  getAuthUrl,
  handleCallback,
  getAccounts,
  createScheduledVideo,
  getScheduledVideos,
  disconnectAccount,
  getPlaylists,
  getAudioInfo,
  searchAudio
} = require('../controllers/youtubeController');

const router = express.Router();

// Configure multer for file uploads
const upload = multer({ dest: 'uploads/' });

// Get OAuth URL for YouTube authentication
router.get('/auth/url', requireAuth, getAuthUrl);

// Handle OAuth callback
router.get('/oauth/callback', handleCallback);

// Get user's YouTube accounts
router.get('/accounts', requireAuth, getAccounts);

// Disconnect YouTube account
router.delete('/accounts/:accountId', requireAuth, disconnectAccount);

// Create scheduled video upload
router.post('/videos', requireAuth, createScheduledVideo);

// Get user's scheduled videos
router.get('/videos', requireAuth, getScheduledVideos);

// Get YouTube playlists for a specific account
router.get('/playlists/:accountId', requireAuth, getPlaylists);

// Get audio info from YouTube URL
router.get('/audio-info', requireAuth, getAudioInfo);

// Search audio by query
router.get('/audio-search', requireAuth, searchAudio);

// Upload video files for scheduled upload
router.post('/upload', [
  requireAuth,
  upload.fields([
    { name: 'videoFile', maxCount: 1 },
    { name: 'thumbnailFile', maxCount: 1 },
    { name: 'audioFile', maxCount: 1 }
  ])
], async (req, res) => {
  try {
    const { accountId, title, description, categoryId, privacyStatus, tags, publishType, scheduleDate, scheduleTime, scraperVideoUrl, scraperVideoId, videoEffect, playlistId, madeForKids, audioRemixUrl, audioStartTime, audioEndTime, audioVolume, videoVolume } = req.body;

    if (!accountId) {
      return res.status(400).send("YouTube account ID is required.");
    }

    const videoData = {
      userId: req.user.id,
      accountId: parseInt(accountId),
      title: title || 'Untitled Video',
      description: description || '',
      tags: tags || '',
      categoryId: categoryId || '22',
      privacyStatus: privacyStatus || 'private',
      publishType: publishType || 'now',
      thumbnailPath: req.files.thumbnailFile ? req.files.thumbnailFile[0].path : null,
      audioFilePath: req.files.audioFile ? req.files.audioFile[0].path : null,
      publishAt: null,
      videoEffect: videoEffect || 'none', // Tambahkan videoEffect
      playlistId: playlistId || null,     // Tambahkan playlistId
      madeForKids: madeForKids === 'yes',  // Tambahkan madeForKids
      audioRemixUrl: audioRemixUrl || null, // Tambahkan audioRemixUrl
      audioStartTime: audioStartTime ? parseInt(audioStartTime) : null,
      audioEndTime: audioEndTime ? parseInt(audioEndTime) : null,
      audioVolume: audioVolume ? parseFloat(audioVolume) : null, // Tambahkan audioVolume
      videoVolume: videoVolume ? parseFloat(videoVolume) : null // Tambahkan videoVolume
    };

    // Handle scheduling
    if (publishType === 'schedule' && scheduleDate && scheduleTime) {
      const localDateTime = new Date(`${scheduleDate}T${scheduleTime}`);
      videoData.publishAt = localDateTime;
    }

    // Handle scraper video download
    if (scraperVideoUrl) {
      console.log('📥 Processing scraper video URL:', scraperVideoUrl);

      try {
        const downloadedFilePath = await downloadVideo(scraperVideoUrl);
        videoData.filePath = downloadedFilePath;
        videoData.scraperVideoUrl = scraperVideoUrl;
        videoData.scraperVideoId = scraperVideoId;
        console.log('✅ Scraper video downloaded successfully:', downloadedFilePath);
      } catch (downloadError) {
        console.error('❌ Failed to download scraper video:', downloadError);
        return res.status(500).send('Failed to download video from scraper URL: ' + downloadError.message);
      }
    } else if (req.files.videoFile && req.files.videoFile[0]) {
      videoData.filePath = req.files.videoFile[0].path;
    } else {
      return res.status(400).send("Video file is required.");
    }

    // Handle audio remix download
    if (audioRemixUrl) {
      console.log('📥 Processing audio remix URL:', audioRemixUrl);
      try {
        const downloadedAudioPath = await downloadAudio(audioRemixUrl);
        videoData.audioFilePath = downloadedAudioPath; // Ganti audioFilePath dengan audio remix
        console.log('✅ Audio remix downloaded successfully:', downloadedAudioPath);
      } catch (downloadError) {
        console.error('❌ Failed to download audio remix:', downloadError);
        return res.status(500).send('Failed to download audio remix from URL: ' + downloadError.message);
      }
    }

    // Create video record in database
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();

    const video = await prisma.youTubeVideo.create({
      data: videoData
    });

    // If immediate upload, process now
    if (publishType === 'now') {
      const YouTubeScheduler = require('../scheduler');
      const youtubeScheduler = new YouTubeScheduler();
      await youtubeScheduler.processUpload(video);
    }

    res.json({
      message: "Video uploaded successfully",
      video: video
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).send('Upload failed: ' + error.message);
  }
});

module.exports = router;