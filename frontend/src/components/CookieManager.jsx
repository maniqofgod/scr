import React, { useState, useEffect } from 'react';
import api from '../api/axiosConfig';
import './CookieManager.css';

const CookieManager = () => {
  const initialCookies = {
    tiktok: [],
    douyin: [],
    youtube: [],
    instagram: [],
    facebook: [],
  };

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fetchCookies = async () => {
      setLoading(true);
      try {
        const response = await api.get('/config/cookies');
        // Pastikan setiap platform ada di state, bahkan jika kosong
        const fetchedCookies = { ...initialCookies, ...response.data };
        setCookies(fetchedCookies);
      } catch (error) {
        console.error('Gagal memuat cookies:', error);
        setMessage('Gagal memuat cookie yang tersimpan.');
      } finally {
        setLoading(false);
      }
    };
    fetchCookies();
  }, []);
  const [cookies, setCookies] = useState(initialCookies);
  const [inputValues, setInputValues] = useState({
    tiktok: '',
    douyin: '',
    youtube: '',
    instagram: '',
    facebook: '',
  });

  const handleInputChange = (platform, value) => {
    setInputValues(prev => ({ ...prev, [platform]: value }));
  };

  const handleAddCookie = (platform) => {
    const value = inputValues[platform].trim();
    if (value) {
      setCookies(prev => ({
        ...prev,
        [platform]: [...prev[platform], value]
      }));
      setInputValues(prev => ({ ...prev, [platform]: '' }));
    }
  };

  const handleDeleteCookie = (platform, index) => {
    setCookies(prev => ({
      ...prev,
      [platform]: prev[platform].filter((_, i) => i !== index)
    }));
  };

  const handleSaveCookies = async () => {
    setLoading(true);
    setMessage('');
    try {
      await api.post('/config/cookies', cookies);
      setMessage('Cookie berhasil disimpan!');
    } catch (error) {
      console.error('Gagal menyimpan cookies:', error);
      setMessage('Gagal menyimpan cookie. Lihat konsol untuk detail.');
    } finally {
      setLoading(false);
      setTimeout(() => setMessage(''), 3000); // Hapus pesan setelah 3 detik
    }
  };

  const platforms = [
    { key: 'tiktok', name: 'TikTok' },
    { key: 'douyin', name: 'Douyin' },
    { key: 'youtube', name: 'YouTube' },
    { key: 'instagram', name: 'Instagram' },
    { key: 'facebook', name: 'Facebook' },
  ];

  return (
    <div className="cookie-manager">
      <div className="card">
        <h3>Pengaturan Cookie (Admin)</h3>
        
        {platforms.map(platform => (
          <div key={platform.key} className="cookie-platform-section">
            <div className="cookie-input-row">
              <label htmlFor={`${platform.key}-cookie`}>{platform.name}:</label>
              <textarea 
                id={`${platform.key}-cookie`}
                placeholder={`Paste cookie ${platform.name} di sini...`}
                rows="2" 
                value={inputValues[platform.key]} 
                onChange={e => handleInputChange(platform.key, e.target.value)} 
              />
              <button onClick={() => handleAddCookie(platform.key)}>Tambah</button>
        {loading && <p className="status-message">Menyimpan...</p>}
        {message && <p className="status-message success">{message}</p>}
            </div>

            {cookies[platform.key].length > 0 && (
              <div className="cookie-list-container">
                <h4>Daftar Cookie {platform.name}</h4>
                <ul className="cookie-list">
                  {cookies[platform.key].map((cookie, index) => (
                    <li key={index} className="cookie-list-item">
                      <span className="cookie-text">
                        {`Cookie ${index + 1}: ${cookie.substring(0, 50)}...`}
                      </span>
                      <button 
                        className="delete-btn"
                        onClick={() => handleDeleteCookie(platform.key, index)}
                      >
                        Hapus
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ))}

        <button onClick={handleSaveCookies} className="save-all-btn">
          Simpan Semua Cookie
        </button>
      </div>
    </div>
  );
};

export default CookieManager;