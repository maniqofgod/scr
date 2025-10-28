import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axiosConfig';
import './AnalyticsDashboard.css';

const AnalyticsDashboard = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const response = await api.get('/analytics/dashboard');
        setAnalytics(response.data);
        setError(null);
      } catch (err) {
        setError('Gagal memuat data analytics');
        console.error('Error fetching analytics:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="analytics-dashboard">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Memuat data analytics...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="analytics-dashboard">
        <div className="error-message">
          <h2>⚠️ Error</h2>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="analytics-dashboard">
        <div className="no-data">
          <h2>📊 Tidak ada data analytics</h2>
          <p>Belum ada data untuk ditampilkan</p>
        </div>
      </div>
    );
  }

  return (
    <div className="analytics-dashboard">
      <div className="dashboard-header">
        <h1>📊 Dashboard Analytics</h1>
        <p>Statistik dan analisis penggunaan aplikasi</p>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card total-downloads">
          <div className="stat-icon">📥</div>
          <div className="stat-content">
            <h3>{analytics.totalDownloads.toLocaleString()}</h3>
            <p>Total Downloads</p>
          </div>
        </div>

        <div className="stat-card weekly-downloads">
          <div className="stat-icon">📈</div>
          <div className="stat-content">
            <h3>{analytics.downloadsLast7Days.toLocaleString()}</h3>
            <p>Downloads 7 Hari</p>
          </div>
        </div>

        <div className="stat-card monthly-downloads">
          <div className="stat-icon">📊</div>
          <div className="stat-content">
            <h3>{analytics.downloadsLast30Days.toLocaleString()}</h3>
            <p>Downloads 30 Hari</p>
          </div>
        </div>

        <div className="stat-card success-rate">
          <div className="stat-icon">✅</div>
          <div className="stat-content">
            <h3>{analytics.successRate}%</h3>
            <p>Success Rate</p>
          </div>
        </div>

        <div className="stat-card storage">
          <div className="stat-icon">💾</div>
          <div className="stat-content">
            <h3>{analytics.storageEstimate}</h3>
            <p>Estimasi Storage</p>
          </div>
        </div>

        {user?.role === 'admin' && (
          <div className="stat-card total-users">
            <div className="stat-icon">👥</div>
            <div className="stat-content">
              <h3>{analytics.totalUsers.toLocaleString()}</h3>
              <p>Total Users</p>
            </div>
          </div>
        )}
      </div>

      {/* Platform Distribution */}
      <div className="analytics-section">
        <h2>📱 Distribusi Platform</h2>
        <div className="platform-chart">
          {analytics.downloadsByPlatform.length > 0 ? (
            analytics.downloadsByPlatform.map((platform, index) => (
              <div key={index} className="platform-item">
                <div className="platform-info">
                  <span className="platform-name">{platform.platform}</span>
                  <span className="platform-count">{platform.count} downloads</span>
                </div>
                <div className="platform-bar">
                  <div
                    className="platform-bar-fill"
                    style={{
                      width: `${(platform.count / Math.max(...analytics.downloadsByPlatform.map(p => p.count))) * 100}%`
                    }}
                  ></div>
                </div>
              </div>
            ))
          ) : (
            <p className="no-data-text">Belum ada data platform</p>
          )}
        </div>
      </div>

      {/* Daily Downloads Chart */}
      <div className="analytics-section">
        <h2>📅 Downloads Harian (7 hari terakhir)</h2>
        <div className="daily-chart">
          {analytics.dailyDownloads.map((day, index) => (
            <div key={index} className="daily-item">
              <div className="daily-label">{new Date(day.date).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric' })}</div>
              <div className="daily-bar">
                <div
                  className="daily-bar-fill"
                  style={{
                    height: `${Math.max(20, (day.downloads / Math.max(...analytics.dailyDownloads.map(d => d.downloads), 1)) * 100)}px`
                  }}
                  title={`${day.downloads} downloads`}
                ></div>
              </div>
              <div className="daily-value">{day.downloads}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Downloads */}
      <div className="analytics-section">
        <h2>🕒 Downloads Terbaru</h2>
        <div className="recent-downloads">
          {analytics.recentDownloads.length > 0 ? (
            analytics.recentDownloads.map((download, index) => (
              <div key={index} className="recent-item">
                <div className="recent-icon">
                  {download.platform === 'youtube' ? '📺' :
                   download.platform === 'douyin' ? '🎵' :
                   download.platform === 'tiktok' ? '🎶' : '📱'}
                </div>
                <div className="recent-content">
                  <h4>{download.title}</h4>
                  <p>
                    {download.platform} • {new Date(download.createdAt).toLocaleString('id-ID')}
                    {user?.role === 'admin' && download.username && (
                      <span> • {download.username}</span>
                    )}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <p className="no-data-text">Belum ada downloads terbaru</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;