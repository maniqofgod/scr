import React, { useState, useEffect } from 'react';
import './VideoList.css';

const formatBytes = (bytes, decimals = 2) => {
    if (bytes === 0 || !bytes) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};


const VideoList = ({ items, loading, error, onPreview, onSelectionChange, loadingPreviewId, downloadedIds, visibleColumns, itemMetas }) => {
    const [selectedForDownload, setSelectedForDownload] = useState(new Set());

    useEffect(() => {
        setSelectedForDownload(new Set());
    }, [items]);

    useEffect(() => {
        if (onSelectionChange) {
            onSelectionChange(selectedForDownload);
        }
    }, [selectedForDownload, onSelectionChange]);

    const filteredItems = items;

    const handleSelect = (itemId, e) => {
        e.stopPropagation();
        const newSelection = new Set(selectedForDownload);
        if (newSelection.has(itemId)) {
            newSelection.delete(itemId);
        } else {
            newSelection.add(itemId);
        }
        setSelectedForDownload(newSelection);
    };

    const handleSelectAll = (e) => {
        const newSelection = new Set();
        if (e.target.checked) {
            filteredItems.forEach(item => newSelection.add(item.id));
        }
        setSelectedForDownload(newSelection);
    };

    const defaultColumns = {
        duration: true,
        title: true,
        author: true,
        plays_likes: true,
        file_size: true,
    };

    const columns = visibleColumns || defaultColumns;
    const hasItems = filteredItems.length > 0;

    return (
        <div className="card video-list-container">
            <h3>{items.length > 0 ? `Menampilkan ${filteredItems.length} dari ${items.length} item` : 'Item Video'}</h3>
            
            <div className="table-wrapper">
                <table className="video-table">
                    <thead>
                        <tr>
                            <th>
                                <input 
                                    type="checkbox" 
                                    onChange={handleSelectAll}
                                    checked={hasItems && selectedForDownload.size === filteredItems.length}
                                    disabled={!hasItems}
                                />
                            </th>
                            <th>Aksi</th>
                            <th>Platform</th>
                            {columns.duration && <th>Durasi</th>}
                            {columns.title && <th>Judul/Deskripsi</th>}
                            {columns.author && <th>Author</th>}
                            {columns.plays_likes && <th>Plays/Likes</th>}
                            {columns.file_size && <th>Ukuran File</th>}
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan="9" className="placeholder-text">Memuat item...</td></tr>
                        ) : error ? (
                            <tr><td colSpan="9" className="error-text">{error}</td></tr>
                        ) : hasItems ? (
                            filteredItems.map(item => {
                                const meta = itemMetas[item.id];
                                return (
                                <tr key={item.id}>
                                    <td onClick={(e) => e.stopPropagation()}>
                                        <input 
                                            type="checkbox" 
                                            checked={selectedForDownload.has(item.id)}
                                            onChange={(e) => handleSelect(item.id, e)}
                                        />
                                    </td>
                                    <td>
                                        <div className="action-buttons">
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); onPreview(item); }}
                                                className="button-secondary"
                                                disabled={loadingPreviewId === item.id}
                                            >
                                                {loadingPreviewId === item.id ? 'Loading...' : 'Preview'}
                                            </button>
                                        </div>
                                    </td>
                                    <td>{item.platform || 'N/A'}</td>
                                    {columns.duration && <td>{item.duration ? `${Math.floor(item.duration / 60)}:${String(item.duration % 60).padStart(2, '0')}` : 'N/A'}</td>}
                                    {columns.title && <td className="title-cell">{item.title || 'Tidak ada judul'}</td>}
                                    {columns.author && <td>{item.author || 'N/A'}</td>}
                                    {columns.plays_likes && <td>{`${item.play_count || 0} / ${item.like_count || 0}`}</td>}
                                    {columns.file_size && (
                                        <td>
                                            {meta ? (meta.error ? 'Gagal' : formatBytes(meta.filesize)) : 'Memuat...'}
                                        </td>
                                    )}
                                    <td>{downloadedIds.has(item.id) ? 'Selesai' : '-'}</td>
                                </tr>
                                )
                            })
                        ) : (
                            <tr><td colSpan="9" className="placeholder-text">Tidak ada item untuk ditampilkan. Pilih file lain.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default VideoList;