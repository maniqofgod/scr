import React, { useState, useEffect } from 'react';
import api from '../api/axiosConfig';
import { FaPlus, FaTrash, FaKey, FaCheckCircle, FaTimesCircle, FaHourglassHalf, FaSync } from 'react-icons/fa';

const ApiKeyManager = () => {
    const [apiKeys, setApiKeys] = useState([]);
    const [selectedKeyId, setSelectedKeyId] = useState('');
    const [newKey, setNewKey] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const fetchApiKeys = async () => {
        setLoading(true);
        try {
            // Menggunakan endpoint baru untuk pengguna
            const response = await api.get('/keys');
            setApiKeys(response.data);
            const activeKey = response.data.find(k => k.isActive);
            if (activeKey) {
                setSelectedKeyId(activeKey.id);
            } else if (response.data.length > 0) {
                // Jika tidak ada yang aktif, pilih yang pertama
                const firstKeyId = response.data[0].id;
                setSelectedKeyId(firstKeyId);
                // Secara otomatis mengaturnya sebagai aktif jika tidak ada yang aktif
                await api.put(`/keys/${firstKeyId}/set-active`);
            }
        } catch (err) {
            setError('Gagal memuat kunci API.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchApiKeys();
    }, []);

    const handleAddKey = async (e) => {
        e.preventDefault();
        if (!newKey) return;
        setError('');
        try {
            // Menggunakan endpoint baru untuk pengguna
            await api.post('/keys', { key: newKey });
            setNewKey('');
            fetchApiKeys();
        } catch (err) {
            setError(err.response?.data?.message || 'Gagal menambahkan kunci API.');
        }
    };

    const handleDeleteKey = async () => {
        if (!selectedKeyId) return;
        if (window.confirm('Apakah Anda yakin ingin menghapus kunci yang dipilih?')) {
            setError('');
            try {
                // Menggunakan endpoint baru untuk pengguna
                await api.delete(`/keys/${selectedKeyId}`);
                setSelectedKeyId('');
                fetchApiKeys();
            } catch (err) {
                setError('Gagal menghapus kunci API.');
            }
        }
    };

    const handleSelectionChange = async (e) => {
        const newSelectedKeyId = e.target.value;
        setSelectedKeyId(newSelectedKeyId);
        setError('');
        try {
            // Menggunakan endpoint baru untuk pengguna
            await api.put(`/keys/${newSelectedKeyId}/set-active`);
            fetchApiKeys(); // Refresh untuk menunjukkan status aktif yang baru
        } catch (err) {
            setError('Gagal mengatur kunci aktif.');
        }
    };

    const handleValidateKey = async () => {
        if (!selectedKeyId) return;
        setError('');
        try {
            // Menggunakan endpoint baru untuk pengguna
            await api.post(`/keys/${selectedKeyId}/validate`);
            fetchApiKeys();
        } catch (err) {
            setError('Gagal memvalidasi kunci API.');
        }
    };

    const selectedKey = apiKeys.find(k => k.id === selectedKeyId);

    const getValidationIcon = (key) => {
        if (!key) return null;
        if (key.isValid === true) return <FaCheckCircle style={{ color: '#8cff8c', marginLeft: '10px' }} />;
        if (key.isValid === false) return <FaTimesCircle style={{ color: '#ff8c8c', marginLeft: '10px' }} />;
        return <FaHourglassHalf style={{ color: '#ccc', marginLeft: '10px' }} />;
    };

    return (
        <div className="card">
            <h3 style={cardTitleStyle}>Manajemen Kunci API Apify</h3>
            
            {/* Dropdown and Actions */}
            <div style={controlRowStyle}>
                <select value={selectedKeyId} onChange={handleSelectionChange} style={selectStyle} disabled={loading}>
                    {apiKeys.length === 0 && <option>Tidak ada kunci</option>}
                    {apiKeys.map(apiKey => (
                        <option key={apiKey.id} value={apiKey.id}>
                            Kunci API (...{apiKey.key.slice(-8)})
                        </option>
                    ))}
                </select>
                <button onClick={handleValidateKey} style={buttonSecondaryStyle} disabled={!selectedKeyId || loading}><FaSync /> Validasi</button>
                <button onClick={handleDeleteKey} style={deleteButtonStyle} disabled={!selectedKeyId || loading}><FaTrash /></button>
                {getValidationIcon(selectedKey)}
            </div>

            {/* Add New Key Form */}
            <form onSubmit={handleAddKey} style={formStyle}>
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <FaKey style={{ color: '#ccc' }} />
                    <input
                        type="text"
                        value={newKey}
                        onChange={(e) => setNewKey(e.target.value)}
                        placeholder="Masukkan kunci API Apify baru untuk ditambahkan..."
                        style={inputStyle}
                    />
                </div>
                <button type="submit" style={buttonPrimaryStyle}><FaPlus /> Tambah</button>
            </form>

            {error && <p style={errorStyle}>{error}</p>}
        </div>
    );
};

// Styles
const cardTitleStyle = { margin: '0 0 1rem 0', fontSize: '18px', fontWeight: 600, color: '#fff' };
const controlRowStyle = { display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' };
const formStyle = { display: 'flex', gap: '1rem' };
const inputStyle = { flex: 1, padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.2)', backgroundColor: 'rgba(0, 0, 0, 0.2)', color: '#fff', fontSize: '14px' };
const selectStyle = { ...inputStyle, flex: 2 };
const errorStyle = { color: '#ff8c8c', fontWeight: 500, marginTop: '1rem' };

const buttonBase = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '8px 12px', border: '1px solid transparent', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: 500, gap: '8px', transition: 'background-color 0.3s' };
const buttonPrimaryStyle = { ...buttonBase, backgroundColor: '#646cff', color: '#fff' };
const buttonSecondaryStyle = { ...buttonBase, backgroundColor: 'rgba(255, 255, 255, 0.1)', color: '#fff', border: '1px solid rgba(255, 255, 255, 0.2)' };
const deleteButtonStyle = { ...buttonBase, backgroundColor: 'rgba(255, 77, 79, 0.2)', color: '#ff4d4f', border: '1px solid rgba(255, 77, 79, 0.5)' };

export default ApiKeyManager;