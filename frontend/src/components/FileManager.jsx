import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axiosConfig';
import './FileManager.css';

const FileManager = () => {
  const [files, setFiles] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    platform: 'all',
    sortBy: 'date',
    order: 'desc'
  });
  const { user } = useAuth();

  useEffect(() => {
    fetchFiles();
  }, [filters]);

  const fetchFiles = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filters.platform !== 'all') params.append('platform', filters.platform);
      params.append('sortBy', filters.sortBy);
      params.append('order', filters.order);

      const response = await api.get(`/files?${params}`);
      setFiles(response.data.files);
      setStats(response.data.stats);
      setError(null);
    } catch (err) {
      setError('Gagal memuat daftar file');
      console.error('Error fetching files:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (file) => {
    try {
      window.open(file.downloadUrl, '_blank');
    } catch (err) {
      console.error('Error downloading file:', err);
      setError('Gagal mengunduh file');
    }
  };

  const handleDelete = async (fileId) => {
    if (!window.confirm('Apakah Anda yakin ingin menghapus file ini?')) {
      return;
    }

    try {
      await api.delete(`/files/${fileId}`);
      setFiles(files.filter(file => file.id !== fileId));
      // Update stats
      fetchFiles();
    } catch (err) {
      console.error('Error deleting file:', err);
      setError('Gagal menghapus file');
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('id-ID', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getPlatformIcon = (platform) => {
    switch (platform) {
      case 'youtube': return '📺';
      case 'douyin': return '🎵';
      case 'tiktok': return '🎶';
      case 'instagram': return '📸';
      case 'facebook': return '👥';
      default: return '📁';
    }
  };

  if (loading) {
    return (
      <div className="file-manager">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Memuat file...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="file-manager">
      <div className="file-manager-header">
        <h1>📁 File Manager</h1>
        <p>Kelola file yang telah didownload</p>
      </div>

      {/* Stats Overview */}
      {stats && (
        <div className="file-stats">
          <div className="stat-item">
            <span className="stat-icon">📊</span>
            <div className="stat-info">
              <span className="stat-value">{stats.totalFiles}</span>
              <span className="stat-label">Total File</span>
            </div>
          </div>
          <div className="stat-item">
            <span className="stat-icon">💾</span>
            <div className="stat-info">
              <span className="stat-value">{stats.formattedTotalSize}</span>
              <span className="stat-label">Total Ukuran</span>
            </div>
          </div>
          <div className="stat-item">
            <span className="stat-icon">📱</span>
            <div className="stat-info">
              <span className="stat-value">{stats.platforms.length}</span>
              <span className="stat-label">Platform</span>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="file-filters">
        <div className="filter-group">
          <label>Platform:</label>
          <select
            value={filters.platform}
            onChange={(e) => handleFilterChange('platform', e.target.value)}
          >
            <option value="all">Semua Platform</option>
            <option value="youtube">YouTube</option>
            <option value="douyin">Douyin</option>
            <option value="tiktok">TikTok</option>
            <option value="instagram">Instagram</option>
            <option value="facebook">Facebook</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Urutkan:</label>
          <select
            value={filters.sortBy}
            onChange={(e) => handleFilterChange('sortBy', e.target.value)}
          >
            <option value="date">Tanggal</option>
            <option value="title">Judul</option>
            <option value="platform">Platform</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Urutan:</label>
          <select
            value={filters.order}
            onChange={(e) => handleFilterChange('order', e.target.value)}
          >
            <option value="desc">Terbaru</option>
            <option value="asc">Terlama</option>
          </select>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="error-message">
          ⚠️ {error}
        </div>
      )}

      {/* File List */}
      <div className="file-list">
        {files.length === 0 ? (
          <div className="no-files">
            <span className="no-files-icon">📂</span>
            <h3>Belum ada file</h3>
            <p>File yang telah didownload akan muncul di sini</p>
          </div>
        ) : (
          files.map((file) => (
            <div key={file.id} className="file-item">
              <div className="file-icon">
                {getPlatformIcon(file.platform)}
              </div>

              <div className="file-info">
                <h4 className="file-title">{file.title}</h4>
                <div className="file-meta">
                  <span className="file-platform">{file.platform}</span>
                  <span className="file-date">{formatDate(file.createdAt)}</span>
                  <span className="file-size">{file.formattedSize}</span>
                  {!file.fileExists && (
                    <span className="file-missing">File hilang</span>
                  )}
                </div>
              </div>

              <div className="file-actions">
                {file.fileExists ? (
                  <button
                    className="download-btn"
                    onClick={() => handleDownload(file)}
                    title="Download file"
                  >
                    📥
                  </button>
                ) : (
                  <span className="file-not-available" title="File tidak tersedia">
                    ❌
                  </span>
                )}

                <button
                  className="delete-btn"
                  onClick={() => handleDelete(file.id)}
                  title="Hapus file"
                >
                  🗑️
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default FileManager;