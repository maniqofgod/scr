import React, { useState, useEffect } from 'react';
import api from '../api/axiosConfig';

const YouTubeAccountManager = () => {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(null);

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    try {
      setLoading(true);
      const response = await api.get('/youtube/accounts');
      setAccounts(response.data);
    } catch (error) {
      console.error('Error fetching YouTube accounts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConnectAccount = async () => {
    try {
      setConnecting(true);

      // Check if user has valid authentication token
      const token = localStorage.getItem('token');
      if (!token) {
        alert('Anda belum login ke aplikasi. Silakan login terlebih dahulu.');
        return;
      }

      const response = await api.get('/youtube/auth/url', {
        params: {
          redirectHost: import.meta.env.VITE_YOUTUBE_REDIRECT_HOST
        }
      });

      if (response.data.authUrl) {
        console.log('OAuth URL received:', response.data.authUrl);

        // Open OAuth URL in popup window
        const popup = window.open(
          response.data.authUrl,
          'youtube-oauth',
          'width=600,height=700,scrollbars=yes,resizable=yes'
        );

        if (!popup) {
          alert('Popup diblokir browser! Silakan izinkan popup untuk situs ini dan coba lagi.');
          return;
        }

        // Poll for popup closure and check for success
        const checkPopup = setInterval(async () => {
          try {
            if (popup.closed) {
              clearInterval(checkPopup);
              console.log('Popup closed, refreshing accounts...');
              // Refresh accounts list after popup closes
              setTimeout(() => {
                fetchAccounts();
              }, 1000);
            }
          } catch (e) {
            // Handle cross-origin errors
            console.log('Popup closed (cross-origin), refreshing accounts...');
            clearInterval(checkPopup);
            setTimeout(() => {
              fetchAccounts();
            }, 1000);
          }
        }, 1000);

        // Fallback timeout
        setTimeout(() => {
          clearInterval(checkPopup);
          if (!popup.closed) {
            popup.close();
            alert('Proses OAuth timeout. Silakan coba lagi.');
          }
        }, 300000); // 5 minutes timeout
      } else {
        alert('Gagal mendapatkan URL OAuth dari server.');
      }
    } catch (error) {
      console.error('Error getting auth URL:', error);
      let errorMessage = 'Gagal memulai koneksi YouTube.';

      if (error.response?.status === 401) {
        errorMessage = 'Sesi login Anda telah kedaluwarsa. Silakan login ulang ke aplikasi.';
      } else if (error.response?.status === 404) {
        errorMessage = 'Client secret YouTube tidak dikonfigurasi. Silakan hubungi administrator.';
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      }

      alert(errorMessage);
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnectAccount = async (accountId) => {
    if (!window.confirm('Apakah Anda yakin ingin memutus koneksi akun YouTube ini? Semua video yang terkait akan dihapus.')) {
      return;
    }

    try {
      setDisconnecting(accountId);
      await api.delete(`/youtube/accounts/${accountId}`);
      // Refresh the accounts list
      fetchAccounts();
      alert('Akun YouTube berhasil diputus koneksinya.');
    } catch (error) {
      console.error('Error disconnecting account:', error);
      alert('Gagal memutus koneksi akun. Silakan coba lagi.');
    } finally {
      setDisconnecting(null);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Tidak pernah';
    return new Date(dateString).toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="youtube-account-manager">
        <h3>Manajemen Akun YouTube</h3>
        <div className="text-center py-4">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2">Memuat akun YouTube...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="youtube-account-manager" style={{ padding: '20px' }}>
      <h3>Manajemen Akun YouTube</h3>
      <p className="text-muted mb-4">
        Hubungkan dan kelola akun YouTube Anda untuk upload video otomatis.
      </p>

      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h5>Akun Terhubung ({accounts.length})</h5>
        </div>
        <button
          onClick={handleConnectAccount}
          disabled={connecting}
          className="btn btn-success btn-lg"
        >
          {connecting ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" role="status"></span>
              Menghubungkan...
            </>
          ) : (
            <>
              <i className="fas fa-plus me-2"></i>
              Tambah Akun YouTube
            </>
          )}
        </button>
      </div>

      {accounts.length === 0 ? (
        <div className="text-center py-5 border rounded bg-light">
          <i className="fab fa-youtube fa-3x text-secondary mb-3"></i>
          <h5>Belum Ada Akun YouTube Terhubung</h5>
          <p className="text-muted mb-4">
            Hubungkan akun YouTube Anda untuk mulai upload video secara otomatis.
          </p>
          <button
            onClick={handleConnectAccount}
            disabled={connecting}
            className="btn btn-success btn-lg"
          >
            {connecting ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                Menghubungkan...
              </>
            ) : (
              <>
                <i className="fas fa-plus me-2"></i>
                Tambah Akun YouTube
              </>
            )}
          </button>
        </div>
      ) : (
        <div className="row">
          {accounts.map((account) => (
            <div key={account.id} className="col-md-6 mb-4">
              <div className="card h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-start mb-3">
                    <div className="d-flex align-items-center">
                      <i className="fab fa-youtube fa-2x text-danger me-3"></i>
                      <div>
                        <h5 className="card-title mb-1">{account.accountName}</h5>
                        <span className={`badge ${account.isValid ? 'bg-success' : 'bg-warning'}`}>
                          {account.isValid ? 'Aktif' : 'Perlu Refresh'}
                        </span>
                      </div>
                    </div>
                    <div className="dropdown">
                      <button
                        className="btn btn-sm btn-outline-secondary dropdown-toggle"
                        type="button"
                        data-bs-toggle="dropdown"
                        disabled={disconnecting === account.id}
                      >
                        {disconnecting === account.id ? (
                          <span className="spinner-border spinner-border-sm" role="status"></span>
                        ) : (
                          <i className="fas fa-ellipsis-v"></i>
                        )}
                      </button>
                      <ul className="dropdown-menu">
                        <li>
                          <button
                            className="dropdown-item text-danger"
                            onClick={() => handleDisconnectAccount(account.id)}
                            disabled={disconnecting === account.id}
                          >
                            <i className="fas fa-unlink me-2"></i>
                            Putus Koneksi
                          </button>
                        </li>
                      </ul>
                    </div>
                  </div>

                  <div className="row text-sm">
                    <div className="col-6">
                      <strong>Dihubungkan:</strong><br />
                      <small className="text-muted">{formatDate(account.createdAt)}</small>
                    </div>
                    <div className="col-6">
                      <strong>Terakhir Validasi:</strong><br />
                      <small className="text-muted">{formatDate(account.lastValidated)}</small>
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="progress" style={{ height: '6px' }}>
                      <div
                        className={`progress-bar ${account.isValid ? 'bg-success' : 'bg-warning'}`}
                        style={{ width: account.isValid ? '100%' : '50%' }}
                      ></div>
                    </div>
                    <small className="text-muted mt-1 d-block">
                      Status Akun: {account.isValid ? 'Siap untuk upload' : 'Mungkin perlu re-autentikasi'}
                    </small>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 p-3 bg-light rounded">
        <h6><i className="fas fa-info-circle me-2"></i>Petunjuk</h6>
        <ul className="mb-0 small">
          <li>Klik "Tambah Akun YouTube" untuk menambahkan channel YouTube lainnya</li>
          <li>Setiap akun yang terhubung dapat digunakan untuk upload video</li>
          <li>Anda dapat memutus koneksi akun yang tidak lagi diperlukan</li>
          <li>Akun akan divalidasi secara berkala untuk memastikan tetap aktif</li>
        </ul>
      </div>
    </div>
  );
};

export default YouTubeAccountManager;