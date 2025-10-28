import React, { useState, useEffect } from 'react';
import api from '../api/axiosConfig';
import { useAuth } from '../context/AuthContext';
import AdvancedHistoryFilters from '../components/AdvancedHistoryFilters';
import './HistoryPage.css';

const HistoryPage = () => {
  const [history, setHistory] = useState([]);
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    platform: 'all',
    startDate: '',
    endDate: '',
    search: '',
    sortBy: 'createdAt',
    order: 'desc'
  });
  const [selectedItems, setSelectedItems] = useState(new Set());
  const [bulkDeleteLoading, setBulkDeleteLoading] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    fetchHistory();
  }, [user, filters]);

  const fetchHistory = async (offset = 0) => {
    try {
      setLoading(true);

      // Build query parameters
      const params = new URLSearchParams();
      if (filters.platform !== 'all') params.append('platform', filters.platform);
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);
      if (filters.search) params.append('search', filters.search);
      params.append('sortBy', filters.sortBy);
      params.append('order', filters.order);
      params.append('offset', offset);

      let response;
      if (user?.role === 'admin') {
        response = await api.get(`/media/history/all?${params}`);
      } else {
        response = await api.get(`/media/history?${params}`);
      }

      if (offset === 0) {
        setHistory(response.data.history || []);
      } else {
        setHistory(prev => [...prev, ...(response.data.history || [])]);
      }

      setPagination(response.data.pagination);
      setStats(response.data.stats);
      setError(null);
    } catch (err) {
      setError('Gagal memuat riwayat unduhan.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    if (user?.role === 'admin') {
      try {
        const response = await api.get('/users');
        setUsers(response.data);
      } catch (err) {
        console.error('Gagal memuat daftar pengguna:', err);
      }
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [user]);

  const handleFiltersChange = (newFilters) => {
    setFilters(newFilters);
  };

  const handleSearch = () => {
    fetchHistory(0); // Reset pagination
  };

  const handleLoadMore = () => {
    if (pagination?.hasMore) {
      fetchHistory(history.length);
    }
  };

  const handleDownload = async (item) => {
    try {
      const response = await api.get(`/media/download/history/${item.id}`, {
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', item.filename || 'download.mp4');
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Gagal mengunduh file:', err);
      setError('Gagal mengunduh file. Pastikan Anda memiliki izin.');
    }
  };

  const handleSelectItem = (itemId) => {
    const newSelection = new Set(selectedItems);
    if (newSelection.has(itemId)) {
      newSelection.delete(itemId);
    } else {
      newSelection.add(itemId);
    }
    setSelectedItems(newSelection);
  };

  const handleSelectAll = () => {
    if (selectedItems.size === history.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(history.map(item => item.id)));
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedItems.size === 0) {
      alert('Tidak ada item yang dipilih untuk dihapus.');
      return;
    }

    if (!confirm(`Apakah Anda yakin ingin menghapus ${selectedItems.size} item riwayat?`)) {
      return;
    }

    setBulkDeleteLoading(true);
    try {
      const deletePromises = Array.from(selectedItems).map(itemId =>
        api.delete(`/media/history/${itemId}`)
      );

      await Promise.all(deletePromises);
      setSelectedItems(new Set());
      await fetchHistory(0); // Refresh data
      alert(`${selectedItems.size} item riwayat berhasil dihapus.`);
    } catch (err) {
      console.error('Gagal menghapus riwayat:', err);
      setError('Gagal menghapus beberapa item riwayat.');
    } finally {
      setBulkDeleteLoading(false);
    }
  };

  const handleDeleteAll = async () => {
    if (!confirm('Apakah Anda yakin ingin menghapus SEMUA riwayat unduhan? Tindakan ini tidak dapat dibatalkan.')) {
      return;
    }

    setBulkDeleteLoading(true);
    try {
      await api.delete('/media/history/all');
      setSelectedItems(new Set());
      await fetchHistory(0); // Refresh data
      alert('Semua riwayat berhasil dihapus.');
    } catch (err) {
      console.error('Gagal menghapus semua riwayat:', err);
      setError('Gagal menghapus semua riwayat.');
    } finally {
      setBulkDeleteLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="history-page">
        <div className="history-content">
          <div className="loading-spinner">
            <div className="spinner"></div>
            <p>Memuat riwayat...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="history-page">
        <div className="history-content">
          <div className="error-message">⚠️ {error}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="history-page">
      <div className="history-content">
      <div className="card glass-effect">
        <div className="history-header">
          <h1>📋 Riwayat Unduhan</h1>
          {pagination && (
            <div className="history-stats">
              <span>Menampilkan {history.length} dari {pagination.total} item</span>
            </div>
          )}
        </div>

        {/* Bulk Actions */}
        {history.length > 0 && (
          <div className="bulk-actions">
            <div className="select-all-container">
              <label className="select-all-label">
                <input
                  type="checkbox"
                  checked={selectedItems.size === history.length && history.length > 0}
                  onChange={handleSelectAll}
                  className="select-all-checkbox"
                />
                Pilih Semua ({selectedItems.size} terpilih)
              </label>
            </div>

            <div className="bulk-buttons">
              {selectedItems.size > 0 && (
                <button
                  onClick={handleDeleteSelected}
                  disabled={bulkDeleteLoading}
                  className="bulk-delete-btn"
                >
                  {bulkDeleteLoading ? '⏳ Menghapus...' : `🗑️ Hapus Terpilih (${selectedItems.size})`}
                </button>
              )}

              {user?.role === 'admin' && (
                <button
                  onClick={handleDeleteAll}
                  disabled={bulkDeleteLoading}
                  className="delete-all-btn"
                >
                  {bulkDeleteLoading ? '⏳ Menghapus...' : '💥 Hapus Semua Riwayat'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Advanced Filters */}
        <AdvancedHistoryFilters
          filters={filters}
          onFiltersChange={handleFiltersChange}
          onSearch={handleSearch}
        />

        {/* Admin User Filter */}
        {user?.role === 'admin' && (
          <div className="admin-filter">
            <label htmlFor="user-filter">Filter berdasarkan Pengguna: </label>
            <select id="user-filter" value={filters.userId || ''} onChange={(e) => handleFiltersChange({...filters, userId: e.target.value})}>
              <option value="">Semua Pengguna</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.username}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="error-message">
            ⚠️ {error}
          </div>
        )}

        {/* History List */}
        {history.length === 0 && !loading ? (
          <div className="no-history">
            <span className="no-history-icon">📂</span>
            <h3>Belum ada riwayat unduhan</h3>
            <p>Mulai download video untuk melihat riwayat di sini</p>
          </div>
        ) : (
          <>
            <div className="history-list">
              {history.map((item) => (
                <div key={item.id} className="history-item">
                  <div className="history-select">
                    <input
                      type="checkbox"
                      checked={selectedItems.has(item.id)}
                      onChange={() => handleSelectItem(item.id)}
                      className="item-checkbox"
                    />
                  </div>

                  <div className="history-icon">
                    {item.platform === 'youtube' ? '📺' :
                     item.platform === 'douyin' ? '🎵' :
                     item.platform === 'tiktok' ? '🎶' :
                     item.platform === 'instagram' ? '📸' :
                     item.platform === 'facebook' ? '👥' : '📱'}
                  </div>

                  <div className="history-content">
                    <h4 className="history-title">{item.title}</h4>
                    <div className="history-meta">
                      <span className="history-platform">{item.platform}</span>
                      {item.author && <span className="history-author"> • {item.author}</span>}
                      {user?.role === 'admin' && item.user?.username && (
                        <span className="history-user"> • {item.user.username}</span>
                      )}
                      <span className="history-date">
                        {new Date(item.createdAt).toLocaleString('id-ID', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="history-actions">
                    <button onClick={() => handleDownload(item)} className="download-button">
                      📥 Unduh
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Load More Button */}
            {pagination?.hasMore && (
              <div className="load-more-container">
                <button
                  className="load-more-btn"
                  onClick={handleLoadMore}
                  disabled={loading}
                >
                  {loading ? '🔄 Memuat...' : '📄 Muat Lebih Banyak'}
                </button>
              </div>
            )}
          </>
        )}

        {/* Loading Indicator */}
        {loading && history.length > 0 && (
          <div className="loading-more">
            <div className="spinner"></div>
            <span>Memuat data...</span>
          </div>
        )}
      </div>
      </div>
    </div>
  );
};

export default HistoryPage;