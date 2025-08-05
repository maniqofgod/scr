import React, { useState, useEffect } from 'react';
import api from '../api/axiosConfig';

const FileList = ({ onFileSelect }) => {
    const [files, setFiles] = useState([]);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [selectedFile, setSelectedFile] = useState('');

    const fetchFiles = async () => {
        setLoading(true);
        try {
            const response = await api.get('/data/files');
            setFiles(response.data);
        } catch (err) {
            setError('Gagal memuat daftar file.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchFiles();
    }, []);

    const handleLoadFile = async (filename) => {
        try {
            await api.post('/data/files/load', { filename });
            setSelectedFile(filename);
            onFileSelect(filename);
        } catch (err) {
            setError(`Gagal memuat file: ${filename}`);
        }
    };

    const handleDeleteFile = async (filename) => {
        if (window.confirm(`Apakah Anda yakin ingin menghapus ${filename}?`)) {
            try {
                await api.delete('/data/files', { data: { filename } });
                fetchFiles();
                if (selectedFile === filename) {
                    setSelectedFile('');
                    onFileSelect(null);
                }
            } catch (err) {
                setError(`Gagal menghapus file: ${filename}`);
            }
        }
    };

    return (
        <div className="card">
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px'}}>
                <h3 style={cardTitleStyle}>Hasil Scrape (.json)</h3>
                <button onClick={fetchFiles} style={buttonSecondaryStyle}>Refresh</button>
            </div>
            {loading && <p>Memuat...</p>}
            {error && <p style={{ color: '#ff8c8c' }}>{error}</p>}
            <ul style={listStyle}>
                {files.map(file => (
                    <li key={file} style={listItemStyle(selectedFile === file)}>
                        <span style={{ wordBreak: 'break-all', marginRight: '16px' }}>{file}</span>
                        <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                            <button onClick={() => handleLoadFile(file)} style={buttonPrimaryStyle}>Muat</button>
                            <button onClick={() => handleDeleteFile(file)} style={deleteButtonStyle}>Hapus</button>
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
};

// Gaya
const cardTitleStyle = { margin: 0, fontSize: '18px', fontWeight: 600, color: '#fff' };
const listStyle = { listStyle: 'none', padding: 0, margin: 0, maxHeight: '400px', overflowY: 'auto' };
const listItemStyle = (isSelected) => ({
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px',
    borderRadius: '8px',
    marginBottom: '8px',
    backgroundColor: isSelected ? 'rgba(100, 108, 255, 0.3)' : 'rgba(255, 255, 255, 0.05)',
    border: `1px solid ${isSelected ? 'rgba(100, 108, 255, 0.5)' : 'rgba(255, 255, 255, 0.1)'}`,
    transition: 'background-color 0.3s, border-color 0.3s',
});
const buttonBase = { padding: '6px 12px', border: '1px solid transparent', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: 500 };
const buttonPrimaryStyle = { ...buttonBase, backgroundColor: '#646cff', color: '#fff' };
const buttonSecondaryStyle = { ...buttonBase, backgroundColor: 'rgba(255, 255, 255, 0.1)', color: '#fff', border: '1px solid rgba(255, 255, 255, 0.2)' };
const deleteButtonStyle = { ...buttonBase, backgroundColor: 'rgba(255, 77, 79, 0.2)', color: '#ff4d4f', border: '1px solid rgba(255, 77, 79, 0.5)' };

export default FileList;