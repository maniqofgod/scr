import React, { useState, useEffect } from 'react';
import api from '../api/axiosConfig';
import { useAuth } from '../context/AuthContext';
import './HistoryPage.css';

const HistoryPage = () => {
  const [history, setHistory] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setLoading(true);
        let response;
        if (user?.role === 'admin') {
          const params = selectedUserId ? { userId: selectedUserId } : {};
          response = await api.get('/media/history/all', { params });
        } else {
          response = await api.get('/media/history');
        }
        setHistory(response.data);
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

    fetchHistory();
    fetchUsers();
  }, [user, selectedUserId]);

  const handleUserChange = (e) => {
    setSelectedUserId(e.target.value);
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

  if (loading) {
    return <div className="card">Memuat riwayat...</div>;
  }

  if (error) {
    return <div className="card error">{error}</div>;
  }

  return (
    <div className="card glass-effect">
      <h1>Riwayat Unduhan</h1>
      
      {user?.role === 'admin' && (
        <div className="filter-container">
          <label htmlFor="user-filter">Filter berdasarkan Pengguna: </label>
          <select id="user-filter" value={selectedUserId} onChange={handleUserChange}>
            <option value="">Semua Pengguna</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.username}
              </option>
            ))}
          </select>
        </div>
      )}

      {history.length === 0 ? (
        <p>Belum ada riwayat unduhan.</p>
      ) : (
        <table className="history-table">
          <thead>
            <tr>
              <th>Platform</th>
              <th>Judul</th>
              <th>Author</th>
              {user?.role === 'admin' && <th>Pengguna</th>}
              <th>Tanggal</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {history.map((item) => (
              <tr key={item.id}>
                <td>{item.platform}</td>
                <td>{item.title}</td>
                <td>{item.author}</td>
                {user?.role === 'admin' && <td>{item.user?.username || 'N/A'}</td>}
                <td>{new Date(item.createdAt).toLocaleString()}</td>
                <td>
                  <button onClick={() => handleDownload(item)} className="download-button">
                    Unduh
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default HistoryPage;