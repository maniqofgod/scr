import React, { useState, useEffect } from 'react';
import axios from '../api/axiosConfig';
import { useAuth } from '../context/AuthContext';
import './YouTubeUploadPage.css';
import ScrapeFileManager from '../components/ScrapeFileManager';
import VideoPlayerModal from '../components/VideoPlayerModal';
import JsonResultViewer from '../components/JsonResultViewer';
import { FaExternalLinkAlt, FaPlay, FaPlus } from 'react-icons/fa';

const YouTubeUploadPage = () => {
  const { logout } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [videos, setVideos] = useState([]);
  const [selectedScraperFile, setSelectedScraperFile] = useState('');
  const [scraperResults, setScraperResults] = useState([]);
  const setStoredItem = (key, value) => {
    localStorage.setItem(key, value);
  };

  const getStoredItem = (key) => {
    return localStorage.getItem(key);
  };

  const [selectedAccount, setSelectedAccount] = useState(() => getStoredItem('selectedYouTubeAccount') || '');
  const [playlists, setPlaylists] = useState([]);
  const [selectedPlaylist, setSelectedPlaylist] = useState(() => getStoredItem('selectedYouTubePlaylist') || '');
  const [selectedScraperResult, setSelectedScraperResult] = useState('');
  const [selectedScraperData, setSelectedScraperData] = useState(null);
  const [clientSecrets, setClientSecrets] = useState([]);
  const [selectedClientSecret, setSelectedClientSecret] = useState(() => getStoredItem('selectedYouTubeClientSecret') || '');
  const [uploadForm, setUploadForm] = useState({
    title: '',
    description: '',
    tags: '',
    categoryId: '22',
    privacyStatus: 'public',
    publishType: 'now',
    scheduleDate: '',
    scheduleTime: '',
    madeForKids: 'no', // Default to 'no'
    videoEffect: 'none' // Default to no effect
  });
  const [files, setFiles] = useState({
    video: null,
    thumbnail: null,
    audio: null
  });
  const [audioRemixUrl, setAudioRemixUrl] = useState('');
  const [audioRemixInfo, setAudioRemixInfo] = useState(null);
  const [loadingAudioSearch, setLoadingAudioSearch] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [previewUrl, setPreviewUrl] = useState(null);
  const [effectPreviewUrl, setEffectPreviewUrl] = useState(null);
  const [loadingPreviewId, setLoadingPreviewId] = useState(null);
  const [generatingContent, setGeneratingContent] = useState(false);
  const [audioSearchQuery, setAudioSearchQuery] = useState('');
  const [audioSearchResults, setAudioSearchResults] = useState([]);
  const [selectedAudioRemix, setSelectedAudioRemix] = useState(''); // Stores the URL of the selected audio remix
  const [audioStartTime, setAudioStartTime] = useState('');
  const [audioEndTime, setAudioEndTime] = useState('');
  const [audioVolume, setAudioVolume] = useState('1.0');
  const [videoVolume, setVideoVolume] = useState('0.5');

  // State untuk JSON results
  const [jsonFiles, setJsonFiles] = useState([]);
  const [selectedJsonFile, setSelectedJsonFile] = useState('');
  const [jsonItems, setJsonItems] = useState([]);
  const [selectedJsonItem, setSelectedJsonItem] = useState('');
  const [selectedJsonData, setSelectedJsonData] = useState(null);

  useEffect(() => {
    loadAccounts();
    loadVideos();
    loadClientSecrets();
    loadJsonFiles();

    // OAuth now handled via popup, no need for redirect checks
  }, []);

  const loadAccounts = async () => {
    try {
      const response = await axios.get('/youtube/accounts');
      const fetchedAccounts = response.data;
      setAccounts(fetchedAccounts);

      const storedSelectedAccount = getStoredItem('selectedYouTubeAccount');
      if (storedSelectedAccount && fetchedAccounts.some(acc => acc.id === storedSelectedAccount)) {
        setSelectedAccount(storedSelectedAccount);
        loadPlaylists(storedSelectedAccount);
      } else if (fetchedAccounts.length > 0) {
        setSelectedAccount(fetchedAccounts[0].id);
        setStoredItem('selectedYouTubeAccount', fetchedAccounts[0].id);
        loadPlaylists(fetchedAccounts[0].id);
      } else {
        setSelectedAccount('');
        localStorage.removeItem('selectedYouTubeAccount');
        setPlaylists([]);
      }
    } catch (error) {
      console.error('Error loading accounts:', error);
      if (error.response && error.response.status === 401) {
        setMessage('Sesi Anda telah kedaluwarsa. Harap login ulang.');
        logout(); // Logout to redirect to login page
      } else {
        setMessage('Error loading accounts: ' + (error.response?.data?.message || error.message));
      }
    }
  };

  const loadPlaylists = async (accountId) => {
    try {
      const response = await axios.get(`/youtube/playlists/${accountId}`);
      const fetchedPlaylists = response.data;
      setPlaylists(fetchedPlaylists);

      const storedSelectedPlaylist = getStoredItem('selectedYouTubePlaylist');
      if (storedSelectedPlaylist && fetchedPlaylists.some(pl => pl.id === storedSelectedPlaylist)) {
        setSelectedPlaylist(storedSelectedPlaylist);
      } else if (fetchedPlaylists.length > 0) {
        setSelectedPlaylist(fetchedPlaylists[0].id);
        setStoredItem('selectedYouTubePlaylist', fetchedPlaylists[0].id);
      } else {
        setSelectedPlaylist('');
        localStorage.removeItem('selectedYouTubePlaylist');
      }
    } catch (error) {
      console.error('Error loading playlists:', error);
      if (error.response && error.response.status === 401) {
        if (error.response.data?.error?.includes('re-authentication')) {
          setMessage('Akun YouTube ini memerlukan re-autentikasi. Silakan hubungkan ulang akun.');
        } else {
          setMessage('Sesi Anda telah kedaluwarsa. Harap login ulang.');
          logout(); // Logout if it's app auth 401
        }
      } else {
        setMessage('Error loading playlists: ' + (error.response?.data?.message || error.message));
      }
      setPlaylists([]);
    }
  };

  const loadVideos = async () => {
    try {
      const response = await axios.get('/youtube/videos');
      setVideos(response.data);
    } catch (error) {
      console.error('Error loading videos:', error);
    }
  };

  const loadClientSecrets = async () => {
    try {
      const response = await axios.get('/admin/client-secrets');
      const youtubeSecrets = response.data.filter(secret => secret.platform === 'youtube' && secret.isActive);
      setClientSecrets(youtubeSecrets);

      const storedSelected = getStoredItem('selectedYouTubeClientSecret');
      if (storedSelected && youtubeSecrets.some(secret => secret.id === parseInt(storedSelected))) {
        setSelectedClientSecret(storedSelected);
      } else if (youtubeSecrets.length > 0) {
        setSelectedClientSecret(youtubeSecrets[0].id.toString());
        setStoredItem('selectedYouTubeClientSecret', youtubeSecrets[0].id.toString());
      } else {
        setSelectedClientSecret('');
        localStorage.removeItem('selectedYouTubeClientSecret');
      }
    } catch (error) {
      console.error('Error loading client secrets:', error);
      setClientSecrets([]);
    }
  };

  const loadJsonFiles = async () => {
    try {
      const response = await axios.get('/data/files?all=true');
      const allJsonFiles = response.data.filter(file => file.toLowerCase().endsWith('.json'));
      setJsonFiles(allJsonFiles);
    } catch (error) {
      console.error('Error loading JSON files:', error);
    }
  };

  const loadJsonItems = async (filename) => {
    try {
      const response = await axios.get(`/data/items?filename=${encodeURIComponent(filename)}`);
      const validItems = response.data.filter(item =>
        item.title &&
        item.title !== 'Tanpa Judul' &&
        item.title.trim() !== '' &&
        item.id
      );
      setJsonItems(validItems);
      return validItems;
    } catch (error) {
      console.error('Error loading JSON items:', error);
      setJsonItems([]);
      return [];
    }
  };

  const connectYouTube = async () => {
    try {
      const response = await axios.get('/youtube/auth/url', {
        params: {
          clientSecretId: selectedClientSecret,
          redirectHost: import.meta.env.VITE_YOUTUBE_REDIRECT_HOST
        }
      });

      if (response.data.authUrl) {
        // Open OAuth URL in popup window
        const popup = window.open(
          response.data.authUrl,
          'youtube-oauth',
          'width=600,height=700,scrollbars=yes,resizable=yes'
        );

        if (!popup) {
          alert('Popup blocked! Please allow popups for this site and try again.');
          setMessage('Popup blocked! Please allow popups for this site and try again.');
          return;
        }

        // Poll for popup closure and check for success
        const checkPopup = setInterval(async () => {
          try {
            if (popup.closed) {
              clearInterval(checkPopup);
              // Refresh accounts and playlists after popup closes
              setTimeout(() => {
                loadAccounts();
              }, 1000);
            }
          } catch (e) {
            // Handle cross-origin errors
            clearInterval(checkPopup);
            setTimeout(() => {
              loadAccounts();
            }, 1000);
          }
        }, 1000);

        // Fallback timeout
        setTimeout(() => {
          clearInterval(checkPopup);
          if (!popup.closed) {
            popup.close();
            setMessage('OAuth process timed out. Please try again.');
          }
        }, 300000); // 5 minutes timeout
      }
    } catch (error) {
      setMessage('Error connecting to YouTube: ' + (error.response?.data?.message || error.message));
    }
  };

  const loadScraperFileContent = async (filename) => {
    try {
      const response = await axios.get(`/data/items?filename=${encodeURIComponent(filename)}`);
      const validResults = response.data.filter(item =>
        item.title &&
        item.title !== 'Tanpa Judul' &&
        item.title.trim() !== '' &&
        item.id
      );
      setScraperResults(validResults);
      return validResults; // Mengembalikan hasil untuk digunakan di handleScraperFileChange
    } catch (error) {
      console.error('Error loading scraper file content:', error);
      setScraperResults([]);
      return [];
    }
  };

  const handleScraperFileChange = (filename, owner) => {
    setSelectedScraperFile(filename);
    setSelectedScraperResult('');
    setSelectedScraperData(null);
    setScraperResults([]);

    if (filename) {
      loadScraperFileContent(filename).then(results => {
        if (results && results.length > 0) {
          const firstItem = results[0];
          setSelectedScraperResult(firstItem.id);
          setSelectedScraperData(firstItem);
          setUploadForm(prev => ({
            ...prev,
            title: firstItem.title || '',
            description: `Video viral dari: ${firstItem.author || 'Unknown'}\n\n${firstItem.title || ''}\n\n#YouTube #Viral #Trending`,
            tags: `youtube,viral,trending${firstItem.author ? ',' + firstItem.author.replace(/\s+/g, '').toLowerCase() : ''}`
          }));
          setFiles(prev => ({
            ...prev,
            video: null
          }));
        } else {
          setSelectedScraperResult('');
          setSelectedScraperData(null);
          setUploadForm(prev => ({
            ...prev,
            title: '',
            description: '',
            tags: ''
          }));
        }
      });
    } else {
      // Reset form jika tidak ada file yang dipilih
      setUploadForm(prev => ({
        ...prev,
        title: '',
        description: '',
        tags: ''
      }));
    }
  };

  const handleScraperResultChange = (e) => {
    const selectedId = e.target.value;
    setSelectedScraperResult(selectedId);

    if (selectedId) {
      // Cari item yang dipilih dari scraper results
      const selectedItem = scraperResults.find(item => item.id === selectedId);
      if (selectedItem) {
        setSelectedScraperData(selectedItem);
        // Auto-fill title dan description dari data scraper
        setUploadForm(prev => ({
          ...prev,
          title: selectedItem.title || '',
          description: `${selectedItem.title || ''}\n\n#YouTube #Viral #Trending`,
          tags: `youtube,viral,trending`
        }));
        // Reset file video karena akan download dari URL
        setFiles(prev => ({
          ...prev,
          video: null
        }));
      }
    } else {
      // Reset form jika tidak ada yang dipilih
      setSelectedScraperData(null);
      setUploadForm(prev => ({
        ...prev,
        title: '',
        description: '',
        tags: ''
      }));
    }
  };

  const handleJsonFileChange = (e) => {
    const filename = e.target.value;
    setSelectedJsonFile(filename);
    setSelectedJsonItem('');
    setSelectedJsonData(null);
    setJsonItems([]);

    if (filename) {
      loadJsonItems(filename).then(items => {
        if (items && items.length > 0) {
          setSelectedJsonItem(items[0].id);
          setSelectedJsonData(items[0]);
          // Reset video file karena akan menggunakan data dari JSON
          setFiles(prev => ({
            ...prev,
            video: null
          }));
        }
      });
    }
  };

  const handleJsonItemChange = (e) => {
    const selectedId = e.target.value;
    setSelectedJsonItem(selectedId);

    if (selectedId) {
      const selectedItem = jsonItems.find(item => item.id === selectedId);
      if (selectedItem) {
        setSelectedJsonData(selectedItem);
        // Auto-fill title, description, dan tags dari data JSON
        setUploadForm(prev => ({
          ...prev,
          title: selectedItem.title || '',
          description: `${selectedItem.title || ''}\n\n#YouTube #Viral #Trending`,
          tags: `youtube,viral,trending`
        }));
        // Reset video file karena akan menggunakan data dari JSON
        setFiles(prev => ({
          ...prev,
          video: null
        }));
      }
    } else {
      setSelectedJsonData(null);
      setUploadForm(prev => ({
        ...prev,
        title: '',
        description: '',
        tags: ''
      }));
    }
  };

  const generateContentWithGemini = async () => {
    const originalTitle = uploadForm.title || selectedJsonData?.title;

    if (!originalTitle) {
      alert('Judul video diperlukan untuk generate content!');
      return;
    }

    setGeneratingContent(true);

    try {
      const response = await axios.post('/admin/generate-content', {
        originalTitle: originalTitle
      });

      if (response.data.success) {
        const generatedContent = response.data.content;

        // Update form dengan content yang di-generate
        setUploadForm(prev => ({
          ...prev,
          title: generatedContent.title || prev.title,
          description: generatedContent.description || prev.description,
          tags: generatedContent.tags || prev.tags
        }));

        setMessage('Konten berhasil di-generate menggunakan Gemini AI!');
      } else {
        setMessage('Gagal generate konten: ' + (response.data.message || 'Unknown error'));
      }
    } catch (error) {
      console.error('Error generating content:', error);
      setMessage('Gagal generate konten: ' + (error.response?.data?.message || error.message));
    } finally {
      setGeneratingContent(false);
    }
  };

  const handleFileChange = (e, type) => {
    setFiles(prev => ({
      ...prev,
      [type]: e.target.files[0]
    }));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setUploadForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleAccountChange = (e) => {
    const value = e.target.value;
    setSelectedAccount(value);
    setStoredItem('selectedYouTubeAccount', value);
    setSelectedPlaylist('');
    localStorage.removeItem('selectedYouTubePlaylist'); // Hapus playlist yang tersimpan saat akun berubah
    if (value) {
      loadPlaylists(value);
    } else {
      setPlaylists([]);
    }
  };

  const handleDeleteAccount = async () => {
    if (!selectedAccount) {
      alert('Pilih akun YouTube yang ingin dihapus terlebih dahulu.');
      return;
    }

    const account = accounts.find(acc => acc.id === selectedAccount);
    if (!account) return;

    if (window.confirm(`Apakah Anda yakin ingin menghapus akun YouTube "${account.accountName}"? Semua video yang terkait akan dihapus juga.`)) {
      try {
        await axios.delete(`/youtube/accounts/${selectedAccount}`);
        setMessage('Akun YouTube berhasil dihapus.');
        loadAccounts();
        setSelectedAccount('');
        setSelectedPlaylist('');
        setPlaylists([]);
        localStorage.removeItem('selectedYouTubeAccount');
        localStorage.removeItem('selectedYouTubePlaylist');
      } catch (error) {
        console.error('Error deleting account:', error);
        setMessage('Gagal menghapus akun YouTube: ' + (error.response?.data?.message || error.message));
      }
    }
  };

  const handleClientSecretChange = (e) => {
    const clientSecretId = e.target.value;
    setSelectedClientSecret(clientSecretId);
    setStoredItem('selectedYouTubeClientSecret', clientSecretId);
    setSelectedAccount('');
    setSelectedPlaylist('');
    setPlaylists([]);
    localStorage.removeItem('selectedYouTubeAccount');
    localStorage.removeItem('selectedYouTubePlaylist');
    loadAccounts();
  };

  const handlePreview = async (item) => {
    if (!selectedScraperFile || !item || !item.id || loadingPreviewId) return;
    setLoadingPreviewId(item.id);
    try {
      const params = { filename: selectedScraperFile };
      const response = await axios.get(`/media/preview/${item.id}`, {
        params,
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      setPreviewUrl(url);
    } catch (error) {
      console.error(`Gagal memuat pratinjau:`, error);
      alert(`Gagal memuat pratinjau. Lihat konsol untuk detail.`);
    } finally {
      setLoadingPreviewId(null);
    }
  };

  const handleReauthenticateAccount = async (accountId) => {
    try {
      const response = await axios.get('/youtube/auth/url', {
        params: {
          clientSecretId: selectedClientSecret,
          accountId: accountId,
          redirectHost: import.meta.env.VITE_YOUTUBE_REDIRECT_HOST
        }
      });

      if (response.data.authUrl) {
        // Open OAuth URL in popup window
        const popup = window.open(
          response.data.authUrl,
          'youtube-oauth',
          'width=600,height=700,scrollbars=yes,resizable=yes'
        );

        if (!popup) {
          alert('Popup blocked! Please allow popups for this site and try again.');
          setMessage('Popup blocked! Please allow popups for this site and try again.');
          return;
        }

        // Poll for popup closure and check for success
        const checkPopup = setInterval(async () => {
          try {
            if (popup.closed) {
              clearInterval(checkPopup);
              // Refresh accounts after popup closes
              setTimeout(() => {
                loadAccounts();
              }, 1000);
            }
          } catch (e) {
            // Handle cross-origin errors
            clearInterval(checkPopup);
            setTimeout(() => {
              loadAccounts();
            }, 1000);
          }
        }, 1000);

        // Fallback timeout
        setTimeout(() => {
          clearInterval(checkPopup);
          if (!popup.closed) {
            popup.close();
            setMessage('OAuth process timed out. Please try again.');
          }
        }, 300000); // 5 minutes timeout
      }
    } catch (error) {
      setMessage('Error re-authenticating YouTube account: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleEffectPreview = async () => {
    if (uploadForm.videoEffect === 'none') {
      alert('Pilih efek video terlebih dahulu untuk melihat preview.');
      return;
    }

    // Untuk saat ini, hanya support preview untuk video yang diupload langsung
    if (!files.video) {
      alert('Preview efek hanya tersedia untuk video yang diupload langsung. Untuk video dari scraper/JSON, efek akan diterapkan saat upload.');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('videoFile', files.video);
      formData.append('effect', uploadForm.videoEffect);

      const response = await axios.post('/media/preview-effect', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      setEffectPreviewUrl(url);
    } catch (error) {
      console.error('Gagal memuat preview efek:', error);
      alert('Gagal memuat preview efek. Lihat konsol untuk detail.');
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const formData = new FormData();
      formData.append('accountId', selectedAccount);
      formData.append('title', uploadForm.title);
      formData.append('description', uploadForm.description);
      formData.append('tags', uploadForm.tags);
      formData.append('categoryId', uploadForm.categoryId);
      formData.append('privacyStatus', uploadForm.privacyStatus);
      formData.append('publishType', uploadForm.publishType);
      formData.append('videoEffect', uploadForm.videoEffect);
      formData.append('playlistId', selectedPlaylist);
      formData.append('madeForKids', uploadForm.madeForKids);

      if (uploadForm.publishType === 'schedule') {
        formData.append('scheduleDate', uploadForm.scheduleDate);
        formData.append('scheduleTime', uploadForm.scheduleTime);
      }

      // Jika ada video dari scraper atau JSON, kirim URL untuk didownload
      if (selectedScraperData) {
        formData.append('scraperVideoUrl', selectedScraperData.url);
        formData.append('scraperVideoId', selectedScraperData.id);
      } else if (selectedJsonData) {
        formData.append('scraperVideoUrl', selectedJsonData.url);
        formData.append('scraperVideoId', selectedJsonData.id);
      } else if (files.video) {
        formData.append('videoFile', files.video);
      } else {
        throw new Error('Video file is required');
      }

      if (files.thumbnail) formData.append('thumbnailFile', files.thumbnail);
      if (files.audio) formData.append('audioFile', files.audio);
      if (audioRemixUrl) formData.append('audioRemixUrl', audioRemixUrl);
      if (audioStartTime) formData.append('audioStartTime', audioStartTime);
      if (audioEndTime) formData.append('audioEndTime', audioEndTime);
      if (audioVolume) formData.append('audioVolume', audioVolume);
      if (videoVolume) formData.append('videoVolume', videoVolume);

      const response = await axios.post('/youtube/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setMessage('Video berhasil diupload!');
      loadVideos(); // Refresh video list

      // Reset form
      setUploadForm({
        title: '',
        description: '',
        tags: '',
        categoryId: '22',
        privacyStatus: 'public',
        publishType: 'now',
        scheduleDate: '',
        scheduleTime: '',
        madeForKids: 'no',
        videoEffect: 'none'
      });
      setFiles({ video: null, thumbnail: null, audio: null });
      setAudioRemixUrl('');
      setAudioRemixInfo(null);
      setSelectedAudioRemix('');
      setAudioStartTime('');
      setAudioEndTime('');
      setAudioVolume('1.0');
      setVideoVolume('0.5');
      setSelectedScraperFile('');
      setSelectedScraperResult('');
      setSelectedScraperData(null);
      setScraperResults([]);
      setSelectedJsonFile('');
      setSelectedJsonItem('');
      setSelectedJsonData(null);
      setJsonItems([]);

    } catch (error) {
      setMessage('Upload gagal: ' + (error.response?.data || error.message));
    } finally {
      setLoading(false);
    }
  };

  const isVideoRequired = !selectedScraperData && !selectedJsonData;

  const handleAudioSearch = async () => {
    if (!audioSearchQuery) {
      alert('Harap masukkan kata kunci untuk mencari audio remix.');
      return;
    }
    setLoadingAudioSearch(true);
    setAudioSearchResults([]);
    setAudioRemixInfo(null);
    setSelectedAudioRemix('');
    try {
      const response = await axios.get('/youtube/audio-search', {
        params: { query: audioSearchQuery }
      });
      setAudioSearchResults(response.data);
      setMessage(`Ditemukan ${response.data.length} hasil untuk "${audioSearchQuery}".`);
    } catch (error) {
      console.error('Error searching audio:', error);
      setMessage('Gagal mencari audio: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoadingAudioSearch(false);
    }
  };

  const handleSelectedAudioRemixChange = async (e) => {
    const url = e.target.value;
    setSelectedAudioRemix(url);
    setAudioRemixUrl(url); // Update audioRemixUrl for submission
    setAudioRemixInfo(null); // Clear previous info

    // Auto-adjust volume when audio remix is selected
    if (url && videoVolume === '0.5') {
      setVideoVolume('0.3'); // Reduce video volume to make remix more prominent
    }

    if (url) {
      setLoadingAudioSearch(true);
      try {
        const response = await axios.get('/youtube/audio-info', {
          params: { url: url }
        });
        setAudioRemixInfo(response.data);
        setMessage('Informasi audio remix berhasil ditemukan.');
      } catch (error) {
        console.error('Error fetching selected audio remix info:', error);
        setMessage('Gagal mendapatkan info audio remix: ' + (error.response?.data?.message || error.message));
      } finally {
        setLoadingAudioSearch(false);
      }
    }
  };

  const handleAudioRemixUrlInfo = async () => {
    if (!audioRemixUrl) {
      alert('Harap masukkan URL video YouTube untuk mendapatkan info audio.');
      return;
    }
    setLoadingAudioSearch(true);
    setAudioRemixInfo(null);
    setSelectedAudioRemix(audioRemixUrl); // Set selected audio remix to manual URL

    // Auto-adjust volume when audio remix URL is entered
    if (audioRemixUrl && videoVolume === '0.5') {
      setVideoVolume('0.3'); // Reduce video volume to make remix more prominent
    }

    try {
      const response = await axios.get('/youtube/audio-info', {
        params: { url: audioRemixUrl }
      });
      setAudioRemixInfo(response.data);
      setMessage('Informasi audio remix dari URL berhasil ditemukan.');
    } catch (error) {
      console.error('Error fetching audio remix info from URL:', error);
      setMessage('Gagal mendapatkan info audio remix dari URL: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoadingAudioSearch(false);
    }
  };

  return (
    <div className="youtube-upload-page">
      <h1>YouTube Video Upload</h1>

      {message && <div className="message">{message}</div>}

      {clientSecrets.length === 0 ? (
        <div className="connect-section">
          <p>Tidak ada client secret YouTube yang aktif.</p>
          <p>Silakan tambahkan client secret YouTube di halaman Admin.</p>
        </div>
      ) : (
        <div className="main-content-grid">
          <div className="account-management-panel">
            <h2>Manajemen Akun YouTube</h2>
            <div className="form-group">
              <label>Client Secret YouTube:</label>
              <select
                value={selectedClientSecret}
                onChange={handleClientSecretChange}
                required
              >
                <option value="">Pilih Client Secret</option>
                {clientSecrets.map(secret => (
                  <option key={secret.id} value={secret.id}>
                    {secret.name} ({secret.clientId})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Akun YouTube Terhubung ({accounts.length}):</label>
              <div className="d-flex align-items-center">
                <select
                  value={selectedAccount}
                  onChange={handleAccountChange}
                  required
                  className="flex-grow-1 me-2"
                >
                  <option value="">Pilih Akun</option>
                  {accounts.map(account => (
                    <option key={account.id} value={account.id}>
                      {account.accountName} {account.isValid ? '' : '(Perlu Refresh)'}
                    </option>
                  ))}
                </select>
                {selectedAccount && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleReauthenticateAccount(selectedAccount)}
                      className="btn btn-warning btn-sm me-2"
                      title="Login Ulang Akun YouTube"
                    >
                      🔄 Login Ulang
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteAccount}
                      className="btn btn-danger btn-sm"
                      title="Hapus Akun YouTube"
                    >
                      🗑️ Hapus
                    </button>
                  </>
                )}
              </div>
            </div>

            <button onClick={() => connectYouTube()} className="connect-btn">
              <FaPlus className="me-2" />
              {accounts.length === 0 ? 'Hubungkan Akun YouTube' : 'Tambah Akun YouTube'}
            </button>

            {selectedAccount && playlists.length > 0 && (
              <div className="form-group mt-3">
                <label>Playlist (opsional):</label>
                <select
                  name="playlistId"
                  value={selectedPlaylist}
                  onChange={(e) => {
                    setSelectedPlaylist(e.target.value);
                    setStoredItem('selectedYouTubePlaylist', e.target.value);
                  }}
                >
                  <option value="">Pilih Playlist</option>
                  {playlists.map(playlist => (
                    <option key={playlist.id} value={playlist.id}>
                      {playlist.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="upload-section">
            <h2>Upload Video Baru</h2>

            <div className="json-selector-section">
              <h3>Pilih Data dari Hasil JSON YouTube</h3>
              <div className="form-row">
                <div className="form-group">
                  <label>Pilih File JSON:</label>
                  <select
                    value={selectedJsonFile}
                    onChange={handleJsonFileChange}
                  >
                    <option value="">Pilih File JSON</option>
                    {jsonFiles.map(file => (
                      <option key={file} value={file}>
                        {file}
                      </option>
                    ))}
                  </select>
                </div>

                {jsonItems.length > 0 && (
                  <div className="form-group">
                    <label>Pilih Item:</label>
                    <select
                      value={selectedJsonItem}
                      onChange={handleJsonItemChange}
                    >
                      <option value="">Pilih Item</option>
                      {jsonItems.map(item => (
                        <option key={item.id} value={item.id}>
                          {item.title} - {item.author}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {selectedJsonData && (
                <div className="json-result-display">
                  <h4>Informasi Video:</h4>
                  <JsonResultViewer content={selectedJsonData} />
                </div>
              )}
            </div>

            <form onSubmit={handleUpload} className="upload-form">

              <div className="audio-remix-section">
                <h3>Tambahkan Audio Remix</h3>
                <div className="form-group">
                  <label>Cari Audio Remix (Judul/Kata Kunci):</label>
                  <input
                    type="text"
                    value={audioSearchQuery}
                    onChange={(e) => setAudioSearchQuery(e.target.value)}
                    placeholder="Cari musik remix di YouTube"
                  />
                  <button
                    type="button"
                    onClick={handleAudioSearch}
                    disabled={loadingAudioSearch || !audioSearchQuery}
                    className="btn btn-secondary mt-2"
                  >
                    {loadingAudioSearch ? 'Mencari...' : 'Cari Audio'}
                  </button>
                </div>

                {audioSearchResults.length > 0 && (
                  <div className="form-group mt-3">
                    <label>Pilih Audio Remix:</label>
                    <select
                      value={selectedAudioRemix}
                      onChange={handleSelectedAudioRemixChange}
                    >
                      <option value="">Pilih Audio</option>
                      {audioSearchResults.map(audio => (
                        <option key={audio.id} value={audio.webpage_url}>
                          {audio.title} ({audio.duration_string}) - {audio.uploader}
                        </option>
                      ))}
                    </select>
                    {selectedAudioRemix && audioRemixInfo && (
                      <div className="audio-remix-info mt-2">
                        <h4>Audio Terpilih:</h4>
                        <p><strong>Judul:</strong> {audioRemixInfo.title}</p>
                        <p><strong>Durasi:</strong> {audioRemixInfo.duration_string}</p>
                        <p><strong>Uploader:</strong> {audioRemixInfo.uploader}</p>
                        <a href={audioRemixInfo.webpage_url} target="_blank" rel="noopener noreferrer">Lihat di YouTube <FaExternalLinkAlt /></a>
                      </div>
                    )}
                  </div>
                )}

                <div className="form-group mt-3">
                  <label>Atau Masukkan URL Video YouTube (untuk Audio Remix):</label>
                  <input
                    type="text"
                    value={audioRemixUrl}
                    onChange={(e) => {
                      setAudioRemixUrl(e.target.value);
                      setSelectedAudioRemix(e.target.value); // Set selected audio remix to manual URL
                      setAudioRemixInfo(null); // Clear info if manual URL is typed
                    }}
                    placeholder="Masukkan URL video YouTube"
                  />
                  <button
                    type="button"
                    onClick={handleAudioRemixUrlInfo}
                    disabled={loadingAudioSearch || !audioRemixUrl}
                    className="btn btn-secondary mt-2"
                  >
                    {loadingAudioSearch ? 'Mencari Info...' : 'Dapatkan Info Audio'}
                  </button>
                </div>
                {audioRemixInfo && audioRemixUrl && (
                  <div className="audio-remix-info">
                    <h4>Info Audio dari URL:</h4>
                    <p><strong>Judul:</strong> {audioRemixInfo.title}</p>
                    <p><strong>Durasi:</strong> {audioRemixInfo.duration_string}</p>
                    <p><strong>Uploader:</strong> {audioRemixInfo.uploader}</p>
                    <a href={audioRemixInfo.webpage_url} target="_blank" rel="noopener noreferrer">Lihat di YouTube <FaExternalLinkAlt /></a>

                    <div className="audio-trim-controls mt-3">
                      <h5>Audio Trimming & Volume (opsional)</h5>
                      <div className="form-row">
                        <div className="form-group">
                          <label>Start Time (detik):</label>
                          <input
                            type="number"
                            value={audioStartTime}
                            onChange={(e) => setAudioStartTime(e.target.value)}
                            placeholder="0"
                            min="0"
                            step="0.1"
                          />
                          <small className="text-muted">Waktu mulai audio (biarkan kosong untuk mulai dari awal)</small>
                        </div>
                        <div className="form-group">
                          <label>End Time (detik):</label>
                          <input
                            type="number"
                            value={audioEndTime}
                            onChange={(e) => setAudioEndTime(e.target.value)}
                            placeholder="0 = ikuti durasi video"
                            min="0"
                            step="0.1"
                          />
                          <small className="text-muted">Waktu akhir audio (0 atau kosong = ikuti durasi video)</small>
                        </div>
                      </div>

                      <div className="form-row mt-3">
                        <div className="form-group">
                          <label>Volume Audio Remix:</label>
                          <input
                            type="range"
                            min="0"
                            max="2"
                            step="0.1"
                            value={audioVolume}
                            onChange={(e) => setAudioVolume(e.target.value)}
                            className="volume-slider"
                          />
                          <div className="d-flex justify-content-between">
                            <small className="text-muted">0.0</small>
                            <span className="fw-bold">{audioVolume}x</span>
                            <small className="text-muted">2.0</small>
                          </div>
                          <small className="text-muted">Sesuaikan volume audio remix (0 = silent, 1 = normal, 2 = 2x louder)</small>
                        </div>

                        <div className="form-group">
                          <label>Volume Audio Video Asli:</label>
                          <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.1"
                            value={videoVolume}
                            onChange={(e) => setVideoVolume(e.target.value)}
                            className="volume-slider"
                          />
                          <div className="d-flex justify-content-between">
                            <small className="text-muted">0.0</small>
                            <span className="fw-bold">{videoVolume}x</span>
                            <small className="text-muted">1.0</small>
                          </div>
                          <small className="text-muted">Sesuaikan volume audio asli video (0 = silent, 1 = normal)</small>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {!selectedScraperData && !selectedJsonData && (
                <div className="form-group">
                  <label>Video File:</label>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={(e) => handleFileChange(e, 'video')}
                    required={isVideoRequired}
                  />
                </div>
              )}

              <div className="form-group">
                <label>Title:</label>
                <input
                  type="text"
                  name="title"
                  value={uploadForm.title}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Description:</label>
                <textarea
                  name="description"
                  value={uploadForm.description}
                  onChange={handleInputChange}
                  rows="5"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <button
                    type="button"
                    onClick={generateContentWithGemini}
                    disabled={generatingContent}
                    className="generate-content-btn"
                    title="Generate judul, deskripsi, dan tags"
                  >
                    {generatingContent ? '🔄 Generating...' : '✨ Generate Content'}
                  </button>
                  <button
                    type="button"
                    onClick={handleEffectPreview}
                    className="preview-effect-btn"
                    title="Lihat preview efek video"
                    disabled={!files.video || uploadForm.videoEffect === 'none'}
                  >
                    👁️ Preview Effect
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label>Tags (pisah koma):</label>
                <input
                  type="text"
                  name="tags"
                  value={uploadForm.tags}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label>Efek Video:</label>
                <select
                  name="videoEffect"
                  value={uploadForm.videoEffect}
                  onChange={handleInputChange}
                >
                  <option value="none">Tidak Ada Efek</option>
                  <option value="blur">Blur Ringan</option>
                  <option value="sepia">Efek Sepia</option>
                  <option value="brightness">Kecerahan Tinggi</option>
                  <option value="contrast">Kontras Tinggi</option>
                  <option value="grayscale">Hitam Putih</option>
                  <option value="vintage">Vintage</option>
                  <option value="glow">Efek Glow</option>
                </select>
                <small className="text-muted">
                  Efek akan diterapkan ke video sebelum diupload ke YouTube.
                </small>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Category:</label>
                  <select
                    name="categoryId"
                    value={uploadForm.categoryId}
                    onChange={handleInputChange}
                  >
                    <option value="22">People & Blogs</option>
                    <option value="24">Entertainment</option>
                    <option value="28">Science & Technology</option>
                    <option value="10">Music</option>
                    <option value="17">Sports</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Privacy:</label>
                  <select
                    name="privacyStatus"
                    value={uploadForm.privacyStatus}
                    onChange={handleInputChange}
                  >
                    <option value="public">Public</option>
                    <option value="private">Private</option>
                    <option value="unlisted">Unlisted</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Dibuat untuk Anak-anak (Made for Kids)?</label>
                <select
                  name="madeForKids"
                  value={uploadForm.madeForKids}
                  onChange={handleInputChange}
                  required
                >
                  <option value="no">Tidak, ini tidak dibuat untuk anak-anak</option>
                  <option value="yes">Ya, ini dibuat untuk anak-anak</option>
                </select>
                <small className="text-muted">
                  Terlepas dari lokasi Anda, Anda diwajibkan secara hukum untuk mematuhi Children's Online Privacy Protection Act (COPPA) dan/atau undang-undang lainnya.
                </small>
              </div>

              <div className="form-group">
                <label>Publish Type:</label>
                <select
                  name="publishType"
                  value={uploadForm.publishType}
                  onChange={handleInputChange}
                >
                  <option value="now">Upload Sekarang</option>
                  <option value="schedule">Jadwalkan</option>
                </select>
              </div>

              {uploadForm.publishType === 'schedule' && (
                <div className="form-row">
                  <div className="form-group">
                    <label>Tanggal:</label>
                    <input
                      type="date"
                      name="scheduleDate"
                      value={uploadForm.scheduleDate}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Waktu:</label>
                    <input
                      type="time"
                      name="scheduleTime"
                      value={uploadForm.scheduleTime}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                </div>
              )}

              <div className="form-row">
                <div className="form-group">
                  <label>Thumbnail (opsional):</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileChange(e, 'thumbnail')}
                  />
                </div>
                <div className="form-group">
                  <label>Audio File (opsional):</label>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={(e) => handleFileChange(e, 'audio')}
                  />
                </div>
              </div>

              <button type="submit" disabled={loading} className="upload-btn">
                {loading ? (selectedScraperData ? 'Downloading & Uploading...' : 'Uploading...') : 'Upload Video'}
              </button>
            </form>
          </div>

          <div className="videos-section">
            <h2>Video Terjadwal & Riwayat</h2>
            <div className="videos-list">
              {videos.map(video => (
                <div key={video.id} className="video-item">
                  <div className="video-info">
                    <h3>{video.title}</h3>
                    <p>Status: <span style={{ color: video.status === 'uploaded' ? 'green' : 'inherit' }}>{video.status}</span></p>
                    <p>Akun: {video.account.accountName}</p>
                    {video.publishType === 'schedule' && video.publishAt && (
                      <p>Jadwal: {new Date(video.publishAt).toLocaleString()}</p>
                    )}
                    {video.youtubeVideoId && (
                      <p>YouTube ID: <a href={`https://www.youtube.com/watch?v=${video.youtubeVideoId}`} target="_blank" rel="noopener noreferrer">{video.youtubeVideoId}</a></p>
                    )}
                    {video.errorMessage && (
                      <p className="error">Error: {video.errorMessage}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <VideoPlayerModal
        videoUrl={previewUrl}
        onClose={() => {
          if (previewUrl) window.URL.revokeObjectURL(previewUrl);
          setPreviewUrl(null);
        }}
      />

      <VideoPlayerModal
        videoUrl={effectPreviewUrl}
        onClose={() => {
          if (effectPreviewUrl) window.URL.revokeObjectURL(effectPreviewUrl);
          setEffectPreviewUrl(null);
        }}
      />
    </div>
  );
};

export default YouTubeUploadPage;