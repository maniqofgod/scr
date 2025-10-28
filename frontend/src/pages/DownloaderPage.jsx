import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import ScrapeFileManager from '../components/ScrapeFileManager';
import VideoList from '../components/VideoList';
import VideoPlayerModal from '../components/VideoPlayerModal';
import { FaCheckCircle, FaVideoSlash } from 'react-icons/fa';

import api from '../api/axiosConfig';
import './DownloaderPage.css';

const getNestedValue = (obj, path) => {
  if (!path) return undefined;
  return path.split('.').reduce((acc, part) => acc && acc[part], obj);
};

const formatDuration = (durationValue, format = 'seconds') => {
  if (!durationValue) return null;

  let seconds;

  // Convert based on input format
  switch (format) {
    case 'milliseconds':
      seconds = Math.floor(durationValue / 1000);
      break;
    case 'minutes':
      seconds = Math.floor(durationValue * 60);
      break;
    case 'timestamp':
      // Handle formats like "00:00:00", "0:00", "00:00"
      const timeMatch = durationValue.toString().match(/(\d+):(\d+)(?::(\d+))?/);
      if (timeMatch) {
        const hours = parseInt(timeMatch[1]) || 0;
        const minutes = parseInt(timeMatch[2]) || 0;
        const secs = parseInt(timeMatch[3]) || 0;
        seconds = hours * 3600 + minutes * 60 + secs;
      } else {
        seconds = parseInt(durationValue) || 0;
      }
      break;
    case 'seconds':
    default:
      seconds = parseInt(durationValue) || 0;
      break;
  }

  return seconds;
};

const DownloaderPage = () => {
  const [searchParams] = useSearchParams();
  const initialFile = searchParams.get('file');

  const [activeFile, setActiveFile] = useState(initialFile || null);
  const [activeFileOwner, setActiveFileOwner] = useState(null);
  const [items, setItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [errorItems, setErrorItems] = useState('');
  const [actors, setActors] = useState([]);
  const [activeActor, setActiveActor] = useState(null);
  
  const [previewUrl, setPreviewUrl] = useState(null);
  
  const [itemsToDownload, setItemsToDownload] = useState(new Set());
  const [quality, setQuality] = useState('best');
  const [loadingPreviewId, setLoadingPreviewId] = useState(null);
  const [loadingDownload, setLoadingDownload] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState(null); // { type: 'success' | 'error', message: string }
  const [currentDownloadingItemName, setCurrentDownloadingItemName] = useState('');
  const [downloadedCount, setDownloadedCount] = useState(0);
  const [hideDownloaded, setHideDownloaded] = useState(false); // Toggle untuk hide video yang sudah didownload
  const [hideNotVideo, setHideNotVideo] = useState(false); // Toggle untuk hide item yang bukan video
  const [hideMp3, setHideMp3] = useState(false); // Toggle untuk hide item yang MP3
  const [hideDuplicates, setHideDuplicates] = useState(false); // Toggle untuk hide video duplikat
  const [hideOverOneMinute, setHideOverOneMinute] = useState(false); // Toggle untuk hide video lebih dari 1 menit
  const [hideOverThreeMinutes, setHideOverThreeMinutes] = useState(false); // Toggle untuk hide video lebih dari 3 menit
  const [hideUnderThreeMinutes, setHideUnderThreeMinutes] = useState(false); // Toggle untuk hide video kurang dari 3 menit
  
  const [downloadedIds, setDownloadedIds] = useState(() => {
    const saved = localStorage.getItem('downloadedIds');
    return saved ? new Set(JSON.parse(saved)) : new Set();
  });

  const [visibleColumns, setVisibleColumns] = useState({
    duration: true,
    title: true,
    author: true,
    plays_likes: true,
    file_size: true,
    thumbnail: true,
  });

  const downloadOptions = [
    { label: 'video terbaik', value: 'best' },
    { label: 'video 1080p', value: 'bestvideo[height<=1080]+bestaudio/best[height<=1080]' },
    { label: 'video 720p', value: 'bestvideo[height<=720]+bestaudio/best[height<=720]' },
    { label: 'audio only', value: 'bestaudio' },
  ];

  const fetchActors = useCallback(async () => {
    try {
      const response = await api.get('/config/apify-config');
      setActors(response.data);
    } catch (err) {
      console.error("Gagal memuat aktor:", err);
    }
  }, []);



  useEffect(() => {
    localStorage.setItem('downloadedIds', JSON.stringify(Array.from(downloadedIds)));
  }, [downloadedIds]);

  useEffect(() => {
    fetchActors();
    
    const handleRefresh = () => fetchActors();
    window.addEventListener('refreshActorConfig', handleRefresh);

    return () => {
      window.removeEventListener('refreshActorConfig', handleRefresh);
    };
  }, [fetchActors]);

  useEffect(() => {
    if (initialFile) {
      setActiveFile(initialFile);
    }
  }, [initialFile]);

  useEffect(() => {
    if (activeFile && actors.length > 0) {
      setLoadingItems(true);
      setErrorItems('');

      const params = { filename: activeFile };
      if (activeFileOwner) {
        params.username = activeFileOwner;
      }

      api.get('/data/items', { params })
        .then(response => {
          const rawItems = response.data;
          // Determine platform from filename or actor config
          let platform = null;
          if (activeFile.includes('Youtube')) {
            platform = 'Youtubesearch';
          } else if (activeFile.includes('Instagram')) {
            platform = 'Instagramsearch';
          } else if (activeFile.includes('TikTok') || activeFile.includes('Douyin')) {
            platform = 'TikToksearch';
          }
          const actor = actors.find(a => a.platformId === platform);

          setActiveActor(actor || null);

          let mappedItems;

          if (actor && actor.mapping) {
            const newVisibleColumns = {
              duration: !!actor.mapping.duration,
              title: !!actor.mapping.title,
              author: !!actor.mapping.author,
              plays_likes: !!(actor.mapping.play_count || actor.mapping.like_count),
              file_size: true, // Selalu tampilkan ukuran file
              thumbnail: !!actor.mapping.thumbnail,
            };
            setVisibleColumns(newVisibleColumns);

            mappedItems = rawItems.map(item => {
               const newItem = {
                 id: item.id,
                 platform: platform, // Use the detected platform from filename
               };

               // Gunakan pemetaan dari aktor untuk semua field termasuk URL
               newItem.url = getNestedValue(item, actor.mapping.url) || item.url; // Gunakan mapping atau fallback ke item.url
               newItem.duration = getNestedValue(item, actor.mapping.duration);
               newItem.title = getNestedValue(item, actor.mapping.title) || item.desc || `Item ${item.id}`;
               newItem.author = getNestedValue(item, actor.mapping.author) || 'N/A';

               const plays = getNestedValue(item, actor.mapping.play_count);
               const likes = getNestedValue(item, actor.mapping.like_count);
               newItem.play_count = plays || 0;
               newItem.like_count = likes || 0;

               // Tambahkan thumbnail menggunakan mapping
               newItem.thumbnail = getNestedValue(item, actor.mapping.thumbnail) || item.thumbnail;

               // Proses duration dengan format yang dipilih
               const rawDuration = getNestedValue(item, actor.mapping.duration);
               const durationFormat = actor.mapping.duration_format || 'seconds';
               newItem.duration = formatDuration(rawDuration, durationFormat);

               // Simpan data asli untuk referensi
               newItem.raw = item;

               return newItem;
             });
          } else {
            // Fallback jika tidak ada aktor atau pemetaan
            setVisibleColumns({ duration: true, title: true, author: true, plays_likes: true, file_size: true, thumbnail: true });
            mappedItems = rawItems.map(item => {
              const mappedItem = {
                ...item,
                platform: platform, // Set platform from detection
                url: item.url, // Pastikan URL selalu ada untuk fallback
                title: item.title || item.desc || `Item ${item.id}`,
                author: item.author || item.uploader || 'N/A',
                play_count: item.stats?.playCount || 0,
                like_count: item.stats?.likeCount || 0,
                thumbnail: item.thumbnail,
              };

              // Pastikan duration dalam format detik untuk fallback case
              if (item.duration) {
                mappedItem.duration = formatDuration(item.duration, 'seconds');
              }

              return mappedItem;
            });
          }
          
          setItems(mappedItems);
        })
        .catch(err => {
          setErrorItems('Gagal memuat item video.');
          setItems([]);
          setActiveActor(null);
        })
        .finally(() => {
          setLoadingItems(false);
        });
    } else {
      setItems([]);
      setActiveActor(null);
      setVisibleColumns({ duration: true, title: true, author: true, plays_likes: true, file_size: true, thumbnail: true });
    }
  }, [activeFile, activeFileOwner, actors]);



  const handleFileSelect = (filename, owner) => {
    setActiveFile(filename);
    setActiveFileOwner(owner);
    setItemsToDownload(new Set());
  };

  const handleSelectionChange = (selection) => {
    setItemsToDownload(selection);
  };

  const handleDownload = async (item) => {
    if (!activeFile || !item || !item.id) return;
    // setLoadingDownload(true); // Moved to handleDownloadSelected for overall progress
    setDownloadStatus(null); // Clear previous status
    try {
      const formatToUse = (item.platform && item.platform.includes('instagram')) ? 'best' : quality;
      const params = {
        filename: activeFile,
        quality: formatToUse,
      };
      if (activeFileOwner) {
        params.username = activeFileOwner;
      }
      const response = await api.get(`/media/download/${item.id}`, {
        params,
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;

      // Use item title for filename, sanitize it
      const originalFilename = item.title || item.id || 'video';
      const filename = originalFilename.replace(/[\\?%*:"|<>#]/g, '_').replace(/\s+/g, ' ') + '.mp4';
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();

      setDownloadedIds(prevIds => new Set(prevIds).add(item.id));
      // setDownloadStatus({ type: 'success', message: `Berhasil mengunduh: ${filename}` }); // Notification handled by handleDownloadSelected

      setTimeout(() => {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }, 100);
      return true; // Indicate success
    } catch (error) {
      console.error(`Gagal mengunduh:`, error);
      // setDownloadStatus({ type: 'error', message: `Gagal mengunduh ${item.title || item.id}.` }); // Notification handled by handleDownloadSelected
      return false; // Indicate failure
    } finally {
      // setLoadingDownload(false); // Moved to handleDownloadSelected for overall progress
    }
  };

  const handleDownloadSelected = async () => {
    if (itemsToDownload.size === 0) {
      alert("Tidak ada item yang dipilih untuk diunduh.");
      return;
    }

    setLoadingDownload(true); // Set loading to true for multiple downloads
    setDownloadStatus(null); // Clear previous status
    setCurrentDownloadingItemName('');
    setDownloadedCount(0);

    let successfulDownloads = 0;
    let failedDownloads = 0;
    const failedItems = [];

    // Only process items that are both selected AND currently visible (not filtered out)
    const visibleItems = items.filter(item => {
      // Apply the same filters as VideoList component
      if (hideDownloaded && downloadedIds.has(item.id)) {
        return false;
      }

      if (hideNotVideo) {
        const hasVideoUrl = item.url && (
          item.url.includes('.mp4') ||
          item.url.includes('.webm') ||
          item.url.includes('.avi') ||
          item.url.includes('.mov') ||
          item.url.includes('.mkv') ||
          item.url.includes('.flv') ||
          item.url.includes('.wmv')
        );
        const hasValidDuration = item.duration && item.duration > 0;
        const hasVideoTitle = item.title && !item.title.toLowerCase().includes('audio');

        if (!hasVideoUrl && !hasValidDuration && !hasVideoTitle) {
          return false;
        }
      }

      if (hideMp3) {
        const isAudioFile = item.url && (
          item.url.includes('.mp3') ||
          item.url.includes('.m4a') ||
          item.url.includes('.wav') ||
          item.url.includes('.flac') ||
          item.url.includes('.aac') ||
          item.url.includes('.ogg')
        );
        const isAudioTitle = item.title && (
          item.title.toLowerCase().includes('audio') ||
          item.title.toLowerCase().includes('music') ||
          item.title.toLowerCase().includes('song')
        );

        if (isAudioFile || isAudioTitle) {
          return false;
        }
      }

      if (hideDuplicates) {
        // Create a set of seen titles for this filter
        const seenTitles = new Set();
        // We need to re-filter based on title duplicates
        // Since this is inside a filter, we need to track seen titles across all items
        // This will be handled in VideoList component now
        return true; // Let VideoList handle the duplicate filtering
      }

      if (hideOverOneMinute && item.duration) {
        const durationNum = typeof item.duration === 'string' ? parseFloat(item.duration) : item.duration;
        if (!isNaN(durationNum) && durationNum > 60) {
          return false;
        }
      }

      if (hideOverThreeMinutes && item.duration) {
        const durationNum = typeof item.duration === 'string' ? parseFloat(item.duration) : item.duration;
        if (!isNaN(durationNum) && durationNum > 180) {
          return false;
        }
        // Also hide videos under 1 minute when hideOverThreeMinutes is checked
        if (!isNaN(durationNum) && durationNum < 60) {
          return false;
        }
      }

      if (hideUnderThreeMinutes && item.duration) {
        const durationNum = typeof item.duration === 'string' ? parseFloat(item.duration) : item.duration;
        if (!isNaN(durationNum) && durationNum < 180) {
          return false;
        }
      }

      return true;
    });

    const itemsToProcess = visibleItems.filter(item => itemsToDownload.has(item.id));
    const totalItems = itemsToProcess.length;

    // Update the progress display to show correct total
    setDownloadedCount(0);
    setCurrentDownloadingItemName(`Memulai download ${totalItems} item...`);

    for (let i = 0; i < totalItems; i++) {
      const item = itemsToProcess[i];
      setCurrentDownloadingItemName(item.title || `Item ${item.id}`);
      setDownloadedCount(i + 1);
      try {
        const success = await handleDownload(item);
        if (success) {
          successfulDownloads++;
        } else {
          failedDownloads++;
          failedItems.push(item.title || item.id);
        }
        await new Promise(resolve => setTimeout(resolve, 500)); 
      } catch (error) {
        console.error(`Gagal mengunduh item ${item.id}:`, error);
        failedDownloads++;
        failedItems.push(item.title || item.id);
      }
    }

    setLoadingDownload(false); // Set loading to false after all downloads
    if (successfulDownloads > 0 && failedDownloads === 0) {
      setDownloadStatus({ type: 'success', message: `Berhasil mengunduh ${successfulDownloads} file.` });
    } else if (successfulDownloads > 0 && failedDownloads > 0) {
      setDownloadStatus({ type: 'warning', message: `Berhasil mengunduh ${successfulDownloads} file, ${failedDownloads} gagal: ${failedItems.join(', ')}.` });
    } else {
      setDownloadStatus({ type: 'error', message: `Gagal mengunduh semua file yang dipilih.` });
    }
    setCurrentDownloadingItemName(`Selesai mengunduh ${successfulDownloads} dari ${totalItems} item`); // Update final status
    setDownloadedCount(totalItems); // Set to final count
  };

  const handlePreview = async (item) => {
    if (!activeFile || !item || !item.id || loadingPreviewId) return;
    setLoadingPreviewId(item.id);
    try {
      const params = { filename: activeFile };
      if (activeFileOwner) {
        params.username = activeFileOwner;
      }
      const response = await api.get(`/media/preview/${item.id}`, {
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

  return (
    <div className="downloader-page">
      {loadingDownload && (
        <div className="loading-overlay">
          <div className="loading-spinner"></div>
          <p>Memproses unduhan: {currentDownloadingItemName} ({downloadedCount} dari {itemsToDownload.size})</p>
        </div>
      )}

      {downloadStatus && (
        <div className={`notification ${downloadStatus.type}`}>
          {downloadStatus.message}
          <button onClick={() => setDownloadStatus(null)} className="close-button">X</button>
        </div>
      )}
      <div className="downloader-content">
        <ScrapeFileManager onFileSelect={handleFileSelect} initialFile={initialFile} />
        <VideoList
          items={items}
          loading={loadingItems}
          error={errorItems}
          onPreview={handlePreview}
          onSelectionChange={handleSelectionChange}
          loadingPreviewId={loadingPreviewId}
          downloadedIds={downloadedIds}
          visibleColumns={visibleColumns}
          hideDownloaded={hideDownloaded}
          hideNotVideo={hideNotVideo}
          hideMp3={hideMp3}
          hideDuplicates={hideDuplicates}
          hideOverOneMinute={hideOverOneMinute}
          hideOverThreeMinutes={hideOverThreeMinutes}
          hideUnderThreeMinutes={hideUnderThreeMinutes}
        />
        <div className="download-controls card">
          <div className="control-row">
            <div className="quality-selection">
              <label htmlFor="quality">Kualitas Unduhan:</label>
              <select
                id="quality"
                value={quality}
                onChange={(e) => setQuality(e.target.value)}
                disabled={!activeFile || items.length === 0}
              >
                {downloadOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div className="hide-controls">
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <FaCheckCircle style={{ color: '#28a745', fontSize: '16px' }} />
                <input
                  type="checkbox"
                  checked={hideDownloaded}
                  onChange={(e) => setHideDownloaded(e.target.checked)}
                  style={{ transform: 'scale(1.2)' }}
                />
                Hide video selesai diunduh
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginLeft: '16px' }}>
                <FaVideoSlash style={{ color: '#dc3545', fontSize: '16px' }} />
                <input
                  type="checkbox"
                  checked={hideNotVideo}
                  onChange={(e) => setHideNotVideo(e.target.checked)}
                  style={{ transform: 'scale(1.2)' }}
                />
                Hide jika bukan video
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginLeft: '16px' }}>
                🎵
                <input
                  type="checkbox"
                  checked={hideMp3}
                  onChange={(e) => setHideMp3(e.target.checked)}
                  style={{ transform: 'scale(1.2)' }}
                />
                Hide MP3
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginLeft: '16px' }}>
                🔄
                <input
                  type="checkbox"
                  checked={hideDuplicates}
                  onChange={(e) => setHideDuplicates(e.target.checked)}
                  style={{ transform: 'scale(1.2)' }}
                />
                Hide Duplikat
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginLeft: '16px' }}>
                ⏱️
                <input
                  type="checkbox"
                  checked={hideOverOneMinute}
                  onChange={(e) => setHideOverOneMinute(e.target.checked)}
                  style={{ transform: 'scale(1.2)' }}
                />
                Hide video di atas 1 menit
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginLeft: '16px' }}>
                ⏱️3+
                <input
                  type="checkbox"
                  checked={hideOverThreeMinutes}
                  onChange={(e) => setHideOverThreeMinutes(e.target.checked)}
                  style={{ transform: 'scale(1.2)' }}
                />
                Hide video di atas 3 menit
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginLeft: '16px' }}>
                ⏱️3-
                <input
                  type="checkbox"
                  checked={hideUnderThreeMinutes}
                  onChange={(e) => setHideUnderThreeMinutes(e.target.checked)}
                  style={{ transform: 'scale(1.2)' }}
                />
                Hide video di bawah 3 menit
              </label>
            </div>
          </div>

          <button
            className="button-primary"
            onClick={handleDownloadSelected}
            disabled={itemsToDownload.size === 0 || loadingDownload}
          >
            Download Terpilih ({itemsToDownload.size})
          </button>
        </div>
        
      </div>
      <VideoPlayerModal 
        videoUrl={previewUrl} 
        onClose={() => {
          if (previewUrl) window.URL.revokeObjectURL(previewUrl);
          setPreviewUrl(null);
        }} 
      />
    </div>
  );
};

export default DownloaderPage;
