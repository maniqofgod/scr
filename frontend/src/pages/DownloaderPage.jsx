import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import ScrapeFileManager from '../components/ScrapeFileManager';
import VideoList from '../components/VideoList';
import VideoPlayerModal from '../components/VideoPlayerModal';

import api from '../api/axiosConfig';
import './DownloaderPage.css';

const getNestedValue = (obj, path) => {
  if (!path) return undefined;
  return path.split('.').reduce((acc, part) => acc && acc[part], obj);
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
  const [itemMetas, setItemMetas] = useState({});
  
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

  const fetchMetaData = useCallback(async (itemsToFetch, currentQuality) => {
    const promises = itemsToFetch.map(item => {
      if (!item.url) {
        return { [item.id]: { error: 'URL tidak valid' } };
      }
      return api.get(`/media/info`, { params: { videoUrl: item.url, quality: currentQuality } })
        .then(res => ({ [item.id]: res.data }))
        .catch(err => {
          console.error(`Gagal memuat meta untuk item ${item.id}:`, err);
          return { [item.id]: { error: 'Gagal' } };
        });
    });
    const results = await Promise.all(promises);
    const newMetas = Object.assign({}, ...results);
    setItemMetas(prev => ({ ...prev, ...newMetas }));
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
      setItemMetas({});

      const params = { filename: activeFile };
      if (activeFileOwner) {
        params.username = activeFileOwner;
      }

      api.get('/data/items', { params })
        .then(response => {
          const rawItems = response.data;
          const platform = rawItems.length > 0 ? rawItems[0].platform : null;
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
            };
            setVisibleColumns(newVisibleColumns);

            mappedItems = rawItems.map(item => {
              const newItem = { 
                id: item.id, 
                platform: item.platform, 
                url: item.url, // Pastikan URL selalu ada
              };

              // Gunakan pemetaan dari aktor
              newItem.duration = getNestedValue(item, actor.mapping.duration);
              newItem.title = getNestedValue(item, actor.mapping.title) || item.desc || `Item ${item.id}`;
              newItem.author = getNestedValue(item, actor.mapping.author) || 'N/A';
              
              const plays = getNestedValue(item, actor.mapping.play_count);
              const likes = getNestedValue(item, actor.mapping.like_count);
              newItem.plays_likes = { plays, likes };

              return newItem;
            });
          } else {
            // Fallback jika tidak ada aktor atau pemetaan
            setVisibleColumns({ duration: true, title: true, author: true, plays_likes: true, file_size: true });
            mappedItems = rawItems.map(item => ({
              ...item,
              title: item.title || item.desc || `Item ${item.id}`,
              author: item.author || item.uploader || 'N/A',
              plays_likes: { plays: item.stats?.playCount, likes: item.stats?.likeCount },
            }));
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
      setVisibleColumns({ duration: true, title: true, author: true, plays_likes: true, file_size: true });
    }
  }, [activeFile, activeFileOwner, actors]);

  useEffect(() => {
    if (items.length > 0) {
      setItemMetas({}); // Reset meta saat kualitas berubah
      fetchMetaData(items, quality);
    }
  }, [quality, items, fetchMetaData]);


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
    try {
      const formatToUse = item.platform.includes('instagram') ? 'best' : quality;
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
      
      const contentDisposition = response.headers['content-disposition'];
      let filename = 'download.mp4';
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/);
        if (filenameMatch && filenameMatch.length > 1) {
          filename = filenameMatch[1];
        }
      }
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      
      setDownloadedIds(prevIds => new Set(prevIds).add(item.id));

      setTimeout(() => {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }, 100);

    } catch (error) {
      console.error(`Gagal mengunduh:`, error);
      alert(`Gagal memproses unduhan. Lihat konsol untuk detail.`);
    }
  };

  const handleDownloadSelected = async () => {
    if (itemsToDownload.size === 0) {
      alert("Tidak ada item yang dipilih untuk diunduh.");
      return;
    }
    const itemsToProcess = items.filter(item => itemsToDownload.has(item.id));
    for (const item of itemsToProcess) {
      try {
        await handleDownload(item);
        await new Promise(resolve => setTimeout(resolve, 500)); 
      } catch (error) {
        console.error(`Gagal mengunduh item ${item.id}:`, error);
        alert(`Gagal mengunduh ${item.title || item.id}. Lanjut ke item berikutnya.`);
      }
    }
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
          itemMetas={itemMetas}
        />
        <div className="download-controls card">
          <button className="button-secondary" disabled>Ekspor (CSV)</button>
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
          <button 
            className="button-primary" 
            onClick={handleDownloadSelected}
            disabled={itemsToDownload.size === 0}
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