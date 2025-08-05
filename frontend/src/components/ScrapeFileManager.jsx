import React, { useState, useEffect } from 'react';
import api from '../api/axiosConfig';
import { useAuth } from '../context/AuthContext';
import './ScrapeFileManager.css';

const ScrapeFileManager = ({ onFileSelect, initialFile }) => {
    const [files, setFiles] = useState([]);
    const [selectedFile, setSelectedFile] = useState(initialFile || '');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [users, setUsers] = useState([]);
    const [selectedUser, setSelectedUser] = useState('');
    const { user } = useAuth();

    useEffect(() => {
        const fetchUsers = async () => {
            if (user?.role === 'admin') {
                try {
                    const response = await api.get('/admin/users');
                    setUsers(response.data);
                    setSelectedUser(user.username);
                } catch (err) {
                    setError('Gagal memuat daftar pengguna.');
                }
            }
        };
        fetchUsers();
    }, [user]);

    useEffect(() => {
        const fetchFiles = async () => {
            let usernameToFetch = '';
            if (user?.role === 'admin') {
                usernameToFetch = selectedUser;
            } else if (user) {
                usernameToFetch = user.username;
            }

            if (!usernameToFetch) return;

            setLoading(true);
            setError('');
            try {
                const url = `/data/files?username=${usernameToFetch}`;
                console.log(`Fetching files from URL: ${url}`);
                const response = await api.get(url);
                const sortedFiles = response.data.sort((a, b) => b.localeCompare(a));
                setFiles(sortedFiles);
            } catch (err) {
                setError('Gagal memuat daftar file.');
                setFiles([]);
            } finally {
                setLoading(false);
            }
        };

        fetchFiles();
    }, [user, selectedUser]);

    useEffect(() => {
        if (selectedFile) {
            const owner = user?.role === 'admin' ? selectedUser : user.username;
            onFileSelect(selectedFile, owner);
        }
    }, [selectedFile, onFileSelect, selectedUser, user]);

    const handleFileChange = (e) => {
        setSelectedFile(e.target.value);
    };

    const handleUserChange = (e) => {
        setSelectedUser(e.target.value);
        setSelectedFile('');
        onFileSelect(null);
    };

    const handleDelete = async () => {
        if (!selectedFile) {
            alert("Silakan pilih file terlebih dahulu.");
            return;
        }
        if (window.confirm(`Apakah Anda yakin ingin menghapus ${selectedFile}?`)) {
            try {
                await api.delete('/data/files', { data: { filename: selectedFile } });
                setSelectedFile('');
                onFileSelect(null);
                // Re-fetch files for the current user
                const usernameToFetch = user?.role === 'admin' ? selectedUser : user.username;
                if (usernameToFetch) {
                    setLoading(true);
                    setError('');
                    try {
                        const url = `/data/files?username=${usernameToFetch}`;
                        const response = await api.get(url);
                        const sortedFiles = response.data.sort((a, b) => b.localeCompare(a));
                        setFiles(sortedFiles);
                    } catch (err) {
                        setError('Gagal memuat daftar file.');
                        setFiles([]);
                    } finally {
                        setLoading(false);
                    }
                }
            } catch (err) {
                setError(`Gagal menghapus file: ${selectedFile}`);
            }
        }
    };

    return (
        <div className="card scrape-file-manager">
            <h3>Manajemen File Scrape</h3>
            {user?.role === 'admin' && (
                <div className="input-row">
                    <label>Pilih Pengguna:</label>
                    <select value={selectedUser} onChange={handleUserChange}>
                        {users.map(u => (
                            <option key={u.id} value={u.username}>{u.username}</option>
                        ))}
                    </select>
                </div>
            )}
            {loading && <p>Memuat file...</p>}
            {error && <p className="error-text">{error}</p>}
            <div className="file-controls">
                <select 
                    value={selectedFile} 
                    onChange={handleFileChange}
                    className="file-dropdown"
                    disabled={loading || (user?.role === 'admin' && !selectedUser)}
                >
                    <option value="" disabled>Pilih Hasil Scrape</option>
                    {files.map(file => (
                        <option key={file} value={file}>{file}</option>
                    ))}
                </select>
                <div className="button-group">
                    <button onClick={handleDelete} className="button-base button-delete" disabled={!selectedFile || loading}>
                        Hapus File
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ScrapeFileManager;