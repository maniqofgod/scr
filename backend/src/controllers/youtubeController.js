const { PrismaClient } = require('@prisma/client');
const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');
const { mergeAudioAndVideo, applyVideoEffect } = require('../services/videoProcessor');
const notificationService = require('../services/notificationService');

const prisma = new PrismaClient();

// YouTube OAuth2 scopes yang diperlukan
const SCOPES = [
  'https://www.googleapis.com/auth/youtube.upload',
  'https://www.googleapis.com/auth/youtube',
  'https://www.googleapis.com/auth/youtube.readonly'
];

// Get OAuth authorization URL
const getAuthUrl = async (req, res) => {
  try {
    const { clientSecretId, accountId } = req.query; // Tambahkan accountId
    let clientSecret;

    if (clientSecretId) {
      // Get client secret by ID if provided
      const { getClientSecretById } = require('./clientSecretController');
      clientSecret = await getClientSecretById(clientSecretId);
    } else {
      // Get first active YouTube client secret if no ID provided
      const { getClientSecretByPlatform } = require('./clientSecretController');
      clientSecret = await getClientSecretByPlatform('youtube');
    }

    if (!clientSecret) {
      return res.status(404).json({ error: 'YouTube client secret not found. Please configure client secrets first.' });
    }

    // Gunakan YOUTUBE_REDIRECT_HOST dari env untuk redirectUri agar konsisten
    const redirectUri = `${process.env.YOUTUBE_REDIRECT_HOST}/api/youtube/oauth/callback`;
    // Create OAuth2 client
    const oauth2Client = new google.auth.OAuth2(
      clientSecret.clientId,
      clientSecret.clientSecret,
      redirectUri
    );

    // Generate authorization URL
    const stateData = { clientSecretId: parseInt(clientSecretId), userId: req.user.id };
    if (accountId) {
      stateData.accountId = parseInt(accountId); // Tambahkan accountId ke state jika ada
    }

    const authUrl = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: SCOPES,
      state: JSON.stringify(stateData),
      prompt: 'consent' // Tambahkan ini untuk memaksa layar persetujuan
    });

    res.json({ authUrl });
  } catch (error) {
    console.error('Error generating auth URL:', error);
    res.status(500).json({ error: 'Failed to generate authorization URL' });
  }
};

// Handle OAuth callback
const handleCallback = async (req, res) => {
  try {
    const { code, state } = req.query;

    if (!code || !state) {
      return res.status(400).send('Missing authorization code or state');
    }

    // Parse state to get client secret ID, user ID, and optional account ID
    const stateData = JSON.parse(state);
    const { clientSecretId, userId, accountId } = stateData; // Ambil accountId

    if (!clientSecretId || !userId) {
      return res.status(400).send('Invalid state data');
    }

    // Get client secret from database
    const { getClientSecretById } = require('./clientSecretController');
    const clientSecret = await getClientSecretById(clientSecretId);

    if (!clientSecret) {
      return res.status(404).send('Client secret not found');
    }

    // Create OAuth2 client
    // Gunakan YOUTUBE_REDIRECT_HOST dari env untuk redirectUri agar konsisten
    const redirectUri = `${process.env.YOUTUBE_REDIRECT_HOST}/api/youtube/oauth/callback`;
    const oauth2Client = new google.auth.OAuth2(
      clientSecret.clientId,
      clientSecret.clientSecret,
      redirectUri
    );

    // Exchange authorization code for tokens
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // Get user profile from YouTube
    const youtube = google.youtube({ version: 'v3', auth: oauth2Client });
    const channelResponse = await youtube.channels.list({
      part: 'snippet',
      mine: true
    });

    if (!channelResponse.data.items || channelResponse.data.items.length === 0) {
      return res.status(400).send('No YouTube channel found for this account');
    }

    const channel = channelResponse.data.items[0];
    const accountName = channel.snippet.title;

    // Always try to find existing account by channel name first
    const existingAccount = await prisma.youTubeAccount.findFirst({
      where: {
        userId: userId,
        accountName: accountName
      }
    });

    if (existingAccount) {
      // Update existing account with new tokens (overwrite)
      await prisma.youTubeAccount.update({
        where: { id: existingAccount.id },
        data: {
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token || existingAccount.refreshToken,
          tokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : null,
          isActive: true,
          isValid: true,
          lastValidated: new Date()
        }
      });
    } else {
      // Check if accountId was provided for specific account re-auth
      if (accountId) {
        const targetAccount = await prisma.youTubeAccount.findUnique({
          where: { id: accountId, userId: userId }
        });

        if (targetAccount) {
          // Update the specific account with new tokens
          await prisma.youTubeAccount.update({
            where: { id: targetAccount.id },
            data: {
              accessToken: tokens.access_token,
              refreshToken: tokens.refresh_token || targetAccount.refreshToken,
              tokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : null,
              isActive: true,
              isValid: true,
              lastValidated: new Date()
            }
          });
        } else {
          // Fallback: create new account if target not found
          await prisma.youTubeAccount.create({
            data: {
              userId: userId,
              accountName: accountName,
              accessToken: tokens.access_token,
              refreshToken: tokens.refresh_token || existingAccount.refreshToken,
              tokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : null,
              isActive: true,
              isValid: true,
              lastValidated: new Date()
            }
          });
        }
      } else {
        // Create new account for new channel
        await prisma.youTubeAccount.create({
          data: {
            userId: userId,
            accountName: accountName,
            accessToken: tokens.access_token,
            refreshToken: tokens.refresh_token,
            tokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : null,
            isActive: true,
            isValid: true,
            lastValidated: new Date()
          }
        });
      }
    }

    // Redirect back to frontend
    res.redirect(`${process.env.YOUTUBE_REDIRECT_HOST}/youtube`);
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).send('Authentication failed: ' + error.message);
  }
};

// Get user's YouTube accounts
const getAccounts = async (req, res) => {
  try {
    const accounts = await prisma.youTubeAccount.findMany({
      where: {
        userId: req.user.id,
        isActive: true
      },
      select: {
        id: true,
        accountName: true,
        isValid: true,
        lastValidated: true,
        createdAt: true
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(accounts);
  } catch (error) {
    console.error('Error fetching YouTube accounts:', error);
    res.status(500).json({ error: 'Failed to fetch YouTube accounts' });
  }
};

// Disconnect YouTube account
const disconnectAccount = async (req, res) => {
  try {
    const { accountId } = req.params;

    // Delete account and all related videos
    await prisma.youTubeAccount.delete({
      where: { id: parseInt(accountId), userId: req.user.id }
    });

    res.json({ message: 'YouTube account disconnected successfully' });
  } catch (error) {
    console.error('Error disconnecting YouTube account:', error);

    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'YouTube account not found' });
    }

    res.status(500).json({ error: 'Failed to disconnect YouTube account' });
  }
};
// Get audio info from YouTube URL
const getAudioInfo = async (req, res) => {
  try {
    const { url } = req.query;
    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    const { getVideoInfo } = require('../services/ytdlpService');
    const info = await getVideoInfo(url);

    if (!info) {
      return res.status(404).json({ error: 'No audio information found for the provided URL.' });
    }

    // Filter relevant audio info
    const audioInfo = {
      id: info.id,
      title: info.title,
      duration_string: info.duration_string,
      uploader: info.uploader,
      webpage_url: info.webpage_url,
      thumbnail: info.thumbnail
    };

    res.json(audioInfo);
  } catch (error) {
    console.error('Error fetching audio info:', error);
    res.status(500).json({ error: 'Failed to fetch audio information: ' + error.message });
  }
};

// Process actual upload to YouTube
const processUpload = async (video, io) => {
  try {
    console.log('🎬 Processing YouTube upload for video:', video.id);

    // Update status to processing
    await prisma.youTubeVideo.update({
      where: { id: video.id },
      data: { status: 'processing' }
    });

    // Get account and tokens
    const account = await prisma.youTubeAccount.findUnique({
      where: { id: video.accountId }
    });

    if (!account) {
      throw new Error('YouTube account not found');
    }
    if (!account.refreshToken) {
      await notificationService.createNotification(
        video.userId,
        'youtube_refresh_token_missing',
        `Akun YouTube "${account.accountName}" memerlukan otentikasi ulang karena refresh token tidak ditemukan.`,
        account.id.toString(),
        'YouTubeAccount'
      );
      throw new Error('YouTube account needs re-authentication: Refresh token missing. Please reconnect your YouTube account.');
    }

    // Get client secret
    const { getClientSecretByPlatform } = require('./clientSecretController');
    const clientSecret = await getClientSecretByPlatform('youtube');

    if (!clientSecret) {
      throw new Error('YouTube client secret not found');
    }

    // Create OAuth2 client
    // Gunakan YOUTUBE_REDIRECT_HOST dari env untuk redirectUri agar konsisten
    const redirectUri = `${process.env.YOUTUBE_REDIRECT_HOST}/api/youtube/oauth/callback`;
    const oauth2Client = new google.auth.OAuth2(
      clientSecret.clientId,
      clientSecret.clientSecret,
      redirectUri
    );

    oauth2Client.setCredentials({
      access_token: account.accessToken,
      refresh_token: account.refreshToken,
      expiry_date: account.tokenExpiry ? account.tokenExpiry.getTime() : null
    });

    // Check if video file exists
    if (!fs.existsSync(video.filePath)) {
      throw new Error('Video file not found: ' + video.filePath);
    }

    // Apply video effects if specified
    let processedVideoPath = video.filePath;
    if (video.videoEffect && video.videoEffect !== 'none') {
      console.log('🎨 Applying video effect:', video.videoEffect);
      try {
        // Create temporary output path for processed video
        const tempOutputPath = path.join(path.dirname(video.filePath), `processed_${video.id}_${Date.now()}.mp4`);
        processedVideoPath = await applyVideoEffect(video.filePath, video.videoEffect, tempOutputPath);
        console.log('✅ Video effect applied successfully');
      } catch (effectError) {
        console.error('❌ Failed to apply video effect:', effectError);
        // Continue with original file if effect fails
      }
    }

    // Merge audio if provided
    if (video.audioFilePath && fs.existsSync(video.audioFilePath)) {
      console.log('🔊 Replacing video audio with audio remix');
      console.log(`🎚️ Audio remix volume: ${video.audioVolume || '1.0'}`);
      console.log(`✂️ Trim settings - Start: ${video.audioStartTime || '0'}, End: ${video.audioEndTime || 'none'}`);
      try {
        // Create temporary output path for merged video
        const tempOutputPath = path.join(path.dirname(processedVideoPath), `merged_${video.id}_${Date.now()}.mp4`);
        const mergedPath = await mergeAudioAndVideo(
          processedVideoPath,
          video.audioFilePath,
          video.audioStartTime || null,
          video.audioEndTime || null,
          tempOutputPath,
          parseFloat(video.audioVolume) || 1.0,
          parseFloat(video.videoVolume) || 0.5
        );
        processedVideoPath = mergedPath;
        console.log('✅ Audio merged successfully');
      } catch (mergeError) {
        console.error('❌ Failed to merge audio:', mergeError);
        // Continue with video only if merge fails
      }
    }

    // Prepare upload metadata
    const metadata = {
      snippet: {
        title: video.title,
        description: video.description,
        tags: video.tags ? video.tags.split(',').map(tag => tag.trim()) : [],
        categoryId: video.categoryId
      },
      status: {
        privacyStatus: video.privacyStatus,
        madeForKids: video.madeForKids || false
      }
    };

    // Add to playlist if specified
    if (video.playlistId) {
      metadata.snippet.playlistId = video.playlistId;
    }

    // Upload video to YouTube
    console.log('📤 Uploading video to YouTube...');

    const youtube = google.youtube({ version: 'v3', auth: oauth2Client });
    const response = await youtube.videos.insert({
      part: 'snippet,status',
      requestBody: metadata,
      media: {
        body: fs.createReadStream(processedVideoPath)
      }
    });

    const youtubeVideoId = response.data.id;
    console.log('✅ Video uploaded successfully. YouTube ID:', youtubeVideoId);

    // Upload thumbnail if provided
    if (video.thumbnailPath && fs.existsSync(video.thumbnailPath)) {
      console.log('🖼️ Uploading thumbnail...');
      try {
        await youtube.thumbnails.set({
          videoId: youtubeVideoId,
          media: {
            body: fs.createReadStream(video.thumbnailPath)
          }
        });
        console.log('✅ Thumbnail uploaded successfully');
      } catch (thumbnailError) {
        console.error('❌ Failed to upload thumbnail:', thumbnailError);
        // Don't fail the whole upload if thumbnail fails
      }
    }

    // Update database with success
    await prisma.youTubeVideo.update({
      where: { id: video.id },
      data: {
        status: 'uploaded',
        youtubeVideoId: youtubeVideoId,
        uploadedAt: new Date()
      }
    });

    // Clean up temporary files
    try {
      if (processedVideoPath !== video.filePath) fs.unlinkSync(processedVideoPath);
      if (video.thumbnailPath) fs.unlinkSync(video.thumbnailPath);
      if (video.audioFilePath) fs.unlinkSync(video.audioFilePath);
    } catch (cleanupError) {
      console.error('Warning: Failed to clean up temporary files:', cleanupError);
    }

    console.log('🎉 YouTube upload completed successfully');

    // Emit success event via socket
    if (io) {
      io.emit('youtube_upload_success', {
        videoId: video.id,
        youtubeVideoId: youtubeVideoId,
        title: video.title
      });
    }

    await notificationService.createNotification(
      video.userId,
      'youtube_upload_success',
      `Video "${video.title}" berhasil diunggah ke YouTube.`,
      video.id.toString(),
      'YouTubeVideo'
    );

  } catch (error) {
    console.error('❌ YouTube upload failed:', error);

    // Update database with error
    await prisma.youTubeVideo.update({
      where: { id: video.id },
      data: {
        status: 'failed',
        errorMessage: error.message
      }
    });

    // Emit error event via socket
    if (io) {
      io.emit('youtube_upload_error', {
        videoId: video.id,
        error: error.message
      });
    }

    await notificationService.createNotification(
      video.userId,
      'youtube_upload_failed',
      `Gagal mengunggah video "${video.title}" ke YouTube: ${error.message}`,
      video.id.toString(),
      'YouTubeVideo'
    );

    throw error;
  }
};

// Get YouTube playlists for a specific account
const getPlaylists = async (req, res) => {
  try {
    const { accountId } = req.params;

    // Get account with tokens
    const account = await prisma.youTubeAccount.findFirst({
      where: {
        id: parseInt(accountId),
        userId: req.user.id,
        isActive: true
      }
    });

    if (!account) {
      await notificationService.createNotification(
        req.user.id,
        'youtube_account_not_found',
        'Akun YouTube tidak ditemukan saat mencoba mengambil playlist.',
        null,
        'YouTubeAccount'
      );
      return res.status(404).json({ error: 'YouTube account not found' });
    }

    if (!account.refreshToken) {
      await notificationService.createNotification(
        req.user.id,
        'youtube_refresh_token_missing',
        `Akun YouTube "${account.accountName}" memerlukan otentikasi ulang karena refresh token tidak ditemukan.`,
        account.id.toString(),
        'YouTubeAccount'
      );
      return res.status(401).json({ error: 'YouTube account needs re-authentication: Refresh token missing.' });
    }

    // Create OAuth2 client and set credentials
    const { getClientSecretByPlatform } = require('./clientSecretController');
    const clientSecret = await getClientSecretByPlatform('youtube');

    if (!clientSecret) {
      return res.status(404).json({ error: 'YouTube client secret not found' });
    }

    // Gunakan YOUTUBE_REDIRECT_HOST dari env untuk redirectUri agar konsisten
    const redirectUri = `${process.env.YOUTUBE_REDIRECT_HOST}/api/youtube/oauth/callback`;
    const oauth2Client = new google.auth.OAuth2(
      clientSecret.clientId,
      clientSecret.clientSecret,
      redirectUri
    );

    oauth2Client.setCredentials({
      access_token: account.accessToken,
      refresh_token: account.refreshToken,
      expiry_date: account.tokenExpiry ? account.tokenExpiry.getTime() : null
    });

    // Get playlists from YouTube
    const youtube = google.youtube({ version: 'v3', auth: oauth2Client });
    const response = await youtube.playlists.list({
      part: 'snippet',
      mine: true,
      maxResults: 50
    });

    const playlists = response.data.items.map(playlist => ({
      id: playlist.id,
      title: playlist.snippet.title,
      description: playlist.snippet.description,
      thumbnailUrl: playlist.snippet.thumbnails?.default?.url
    }));

    res.json(playlists);
  } catch (error) {
    console.error('Error fetching YouTube playlists:', error);

    if (error.code === 403 || error.code === 401) {
      // Check if this is a refresh token related error
      if (error.message && (error.message.includes('refresh') || error.message.includes('invalid_grant'))) {
        // Refresh token is invalid, mark account as invalid
        await prisma.youTubeAccount.update({
          where: { id: parseInt(req.params.accountId) },
          data: { isValid: false }
        });
        await notificationService.createNotification(
          req.user.id,
          'youtube_refresh_token_invalid',
          `Akun YouTube "${account.accountName}" memerlukan otentikasi ulang karena refresh token tidak valid.`,
          account.id.toString(),
          'YouTubeAccount'
        );
        return res.status(401).json({ error: 'YouTube account needs re-authentication: Invalid refresh token.' });
      } else {
        // This might be a temporary error (rate limiting, temporary server issues, etc.)
        // Don't mark as invalid, just return error
        return res.status(500).json({ error: 'Temporary error fetching playlists. Please try again later.' });
      }
    }

    res.status(500).json({ error: 'Failed to fetch YouTube playlists' });
  }
};

// Get user's scheduled videos
const getScheduledVideos = async (req, res) => {
  try {
    const videos = await prisma.youTubeVideo.findMany({
      where: { userId: req.user.id },
      include: {
        account: {
          select: {
            id: true,
            accountName: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(videos);
  } catch (error) {
    console.error('Error fetching scheduled videos:', error);
    res.status(500).json({ error: 'Failed to fetch scheduled videos' });
  }
};

// Create scheduled video (legacy function, may not be used)
const createScheduledVideo = async (req, res) => {
  try {
    const { accountId, title, description, tags, categoryId, privacyStatus, publishType, publishAt, filePath } = req.body;

    const video = await prisma.youTubeVideo.create({
      data: {
        userId: req.user.id,
        accountId: parseInt(accountId),
        title,
        description,
        tags,
        categoryId,
        privacyStatus,
        publishType,
        publishAt: publishAt ? new Date(publishAt) : null,
        filePath
      }
    });

    res.json(video);
  } catch (error) {
    console.error('Error creating scheduled video:', error);
    res.status(500).json({ error: 'Failed to create scheduled video' });
  }
};

const searchAudio = async (req, res) => {
  try {
    const { query } = req.query;
    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }

    const { searchAudio: ytdlpSearchAudio } = require('../services/ytdlpService');
    const results = await ytdlpSearchAudio(query);

    res.json(results);
  } catch (error) {
    console.error('Error searching audio:', error);
    res.status(500).json({ error: 'Failed to search audio: ' + error.message });
  }
};

module.exports = {
  getAuthUrl,
  handleCallback,
  getAccounts,
  disconnectAccount,
  getPlaylists,
  getScheduledVideos,
  createScheduledVideo,
  processUpload,
  getAudioInfo,
  searchAudio
};
