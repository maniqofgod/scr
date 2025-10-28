import React, { useState, useEffect } from 'react';
import './VideoList.css';

const VideoList = ({ items, loading, error, onPreview, onSelectionChange, loadingPreviewId, downloadedIds, visibleColumns, hideDownloaded = false, hideNotVideo = false, hideMp3 = false, hideDuplicates = false, hideOverOneMinute = false, hideOverThreeMinutes = false, hideUnderThreeMinutes = false }) => {
    const [selectedForDownload, setSelectedForDownload] = useState(new Set());
    const [selectedItem, setSelectedItem] = useState(null);
    const [checkedItems, setCheckedItems] = useState({});

    useEffect(() => {
        setSelectedForDownload(new Set());
    }, [items]);

    useEffect(() => {
        if (onSelectionChange) {
            onSelectionChange(selectedForDownload);
        }
    }, [selectedForDownload, onSelectionChange]);

    const filteredItems = items.filter(item => {
        // Hide downloaded items if hideDownloaded is true
        if (hideDownloaded && downloadedIds.has(item.id)) {
            return false;
        }

        // Hide non-video items if hideNotVideo is true
        if (hideNotVideo) {
            // Check if item is likely a video based on multiple criteria
            const hasVideoUrl = item.url && (
                item.url.includes('.mp4') ||
                item.url.includes('.webm') ||
                item.url.includes('.avi') ||
                item.url.includes('.mov') ||
                item.url.includes('.mkv') ||
                item.url.includes('.flv') ||
                item.url.includes('.wmv')
            );
            const hasValidDuration = item.duration && item.duration > 0;
            const hasVideoTitle = item.title && !item.title.toLowerCase().includes('audio');
            const isDouyinVideo = item.url && item.url.includes('v5-dy-o');

            // Hide if it doesn't have video indicators
            if (!hasVideoUrl && !hasValidDuration && !hasVideoTitle && !isDouyinVideo) {
                return false;
            }
        }

        // Hide MP3 items if hideMp3 is true
        if (hideMp3) {
            const isAudioFile = item.url && (
                item.url.includes('.mp3') ||
                item.url.includes('.m4a') ||
                item.url.includes('.wav') ||
                item.url.includes('.flac') ||
                item.url.includes('.aac') ||
                item.url.includes('.ogg')
            );
            const isAudioTitle = item.title && (
                item.title.toLowerCase().includes('audio') ||
                item.title.toLowerCase().includes('music') ||
                item.title.toLowerCase().includes('song')
            );

            if (isAudioFile || isAudioTitle) {
                return false;
            }
        }

        // Hide videos over 1 minute if hideOverOneMinute is true
        if (hideOverOneMinute && item.duration) {
            // Convert duration to number if it's a string
            const durationNum = typeof item.duration === 'string' ? parseFloat(item.duration) : item.duration;
            if (!isNaN(durationNum) && durationNum > 60) {
                return false;
            }
        }

        // Hide videos over 3 minutes if hideOverThreeMinutes is true
        if (hideOverThreeMinutes && item.duration) {
            const durationNum = typeof item.duration === 'string' ? parseFloat(item.duration) : item.duration;
            if (!isNaN(durationNum) && durationNum > 180) {
                return false;
            }
        }

        // Hide videos under 3 minutes if hideUnderThreeMinutes is true
        if (hideUnderThreeMinutes && item.duration) {
            const durationNum = typeof item.duration === 'string' ? parseFloat(item.duration) : item.duration;
            if (!isNaN(durationNum) && durationNum < 180) {
                return false;
            }
        }

        // Apply combined logic: if hideOverThreeMinutes is checked, also hide under 1 minute videos
        if (hideOverThreeMinutes && item.duration) {
            const durationNum = typeof item.duration === 'string' ? parseFloat(item.duration) : item.duration;
            if (!isNaN(durationNum) && durationNum < 60) {
                return false;
            }
        }

        return true;
    });

    // Always filter duplicates based on title
    const finalFilteredItems = (() => {
        const titleMap = new Map();
        return filteredItems.filter(item => {
            if (!item.title) return true; // Keep items without title

            // Normalize title for comparison: lowercase, trim, and normalize Unicode
            const titleKey = item.title.toLowerCase().trim().normalize('NFC');

            if (titleMap.has(titleKey)) {
                // Duplicate found, hide it
                console.log('Duplicate found:', item.title, 'original:', titleMap.get(titleKey).title);
                return false;
            } else {
                // First occurrence, keep it
                titleMap.set(titleKey, item);
                return true;
            }
        });
    })();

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
            finalFilteredItems.forEach(item => {
                // Jangan select item yang sudah didownload
                if (!downloadedIds.has(item.id)) {
                    newSelection.add(item.id);
                }
            });
        }
        setSelectedForDownload(newSelection);
    };

    const handleChecklistChange = (itemId, type) => {
        setCheckedItems(prev => ({
            ...prev,
            [itemId]: {
                ...prev[itemId],
                [type]: !prev[itemId]?.[type]
            }
        }));
    };

    const handleRowClick = (item) => {
        // Single click to show detail modal
        setSelectedItem(selectedItem && selectedItem.id === item.id ? null : item);
    };


    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        // Optional: show success message
    };

    const defaultColumns = {
        duration: true,
        title: true,
        author: true,
        plays_likes: true,
        thumbnail: true,
    };

    const columns = visibleColumns || defaultColumns;
    const hasItems = finalFilteredItems.length > 0;

    return (
        <div className="card video-list-container">
            <h3>{items.length > 0 ? `Menampilkan ${finalFilteredItems.length} dari ${items.length} item` : 'Item Video'}</h3>
            
            <div className="table-wrapper">
                <table className="video-table">
                    <thead>
                        <tr>
                            <th>
                                <label>
                                    <input
                                        type="checkbox"
                                        onChange={handleSelectAll}
                                        checked={hasItems && finalFilteredItems.length > 0 && finalFilteredItems.filter(item => !downloadedIds.has(item.id)).every(item => selectedForDownload.has(item.id))}
                                        disabled={!hasItems}
                                    />
                                    Select All
                                </label>
                            </th>
                            <th>Aksi</th>
                            <th>Platform</th>
                            {columns.duration && <th>Durasi</th>}
                            {columns.title && <th>Judul</th>}
                            {columns.thumbnail && <th>Thumbnail</th>}
                            {columns.author && <th>Author</th>}
                            {columns.plays_likes && <th>Plays/Likes</th>}
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan="10" className="placeholder-text">Memuat item...</td></tr>
                        ) : error ? (
                            <tr><td colSpan="10" className="error-text">{error}</td></tr>
                        ) : hasItems ? (
                            finalFilteredItems.map((item, index) => {
                                // Create unique key using combination of id and url as fallback
                                const uniqueKey = item.id || item.url || `item-${index}`;
                                return (
                                <tr key={uniqueKey} onClick={() => handleRowClick(item)} style={{cursor: 'pointer'}}>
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
                                    <td onClick={() => handleRowClick(item)}>{item.platform || 'N/A'}</td>
                                    {columns.duration && <td>{item.duration ? `${Math.floor(item.duration / 60)}:${String(item.duration % 60).padStart(2, '0')}` : 'N/A'}</td>}
                                    {columns.title && <td className="title-cell">{item.title || 'Tidak ada judul'}</td>}
                                    {columns.thumbnail && <td>{item.thumbnail ? <img src={item.thumbnail} alt="Thumbnail" className="thumbnail-img" /> : 'N/A'}</td>}
                                    {columns.author && <td>{item.author || 'N/A'}</td>}
                                    {columns.plays_likes && <td>{`${item.play_count || 0} / ${item.like_count || 0}`}</td>}
                                    <td>{downloadedIds.has(item.id) ? 'Selesai' : '-'}</td>
                                </tr>
                                )
                            })
                        ) : (
                            <tr><td colSpan="10" className="placeholder-text">Tidak ada item untuk ditampilkan. Pilih file lain.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {selectedItem && (
                <div className="video-modal-overlay" onClick={() => setSelectedItem(null)}>
                    <div className="video-modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h4>📹 Detail Video</h4>
                            <button onClick={() => setSelectedItem(null)} className="modal-close-btn">✕</button>
                        </div>

                        <div className="modal-body">
                            <div className="modal-field">
                                <label>🎯 Platform</label>
                                <div className="field-content">
                                    <span>{selectedItem.platform?.toUpperCase() || 'N/A'}</span>
                                    <button onClick={() => copyToClipboard(selectedItem.platform || 'N/A')} className="modal-copy-btn">📋</button>
                                </div>
                            </div>

                            <div className="modal-field">
                                <label>🎬 Judul</label>
                                <div className="field-content">
                                    <span>{selectedItem.title || 'Tidak ada judul'}</span>
                                    <button onClick={() => copyToClipboard(selectedItem.title || 'N/A')} className="modal-copy-btn">📋</button>
                                </div>
                            </div>

                            <div className="modal-field">
                                <label>👤 Author</label>
                                <div className="field-content">
                                    <span>{selectedItem.author || 'N/A'}</span>
                                    <button onClick={() => copyToClipboard(selectedItem.author || 'N/A')} className="modal-copy-btn">📋</button>
                                </div>
                            </div>

                            <div className="modal-field">
                                <label>⏱️ Durasi</label>
                                <div className="field-content">
                                    <span>{selectedItem.duration ? `${Math.floor(selectedItem.duration / 60)}:${String(selectedItem.duration % 60).padStart(2, '0')}` : 'N/A'}</span>
                                    <button onClick={() => copyToClipboard(selectedItem.duration ? `${Math.floor(selectedItem.duration / 60)}:${String(selectedItem.duration % 60).padStart(2, '0')}` : 'N/A')} className="modal-copy-btn">📋</button>
                                </div>
                            </div>

                            <div className="modal-field">
                                <label>📊 Statistik</label>
                                <div className="field-content">
                                    <span>👁️ {selectedItem.play_count || 0} | ❤️ {selectedItem.like_count || 0}</span>
                                    <button onClick={() => copyToClipboard(`Views: ${selectedItem.play_count || 0}, Likes: ${selectedItem.like_count || 0}`)} className="modal-copy-btn">📋</button>
                                </div>
                            </div>

                            <div className="modal-field">
                                <label>🔗 URL Download</label>
                                <div className="field-content">
                                    <span className="modal-url-text">
                                        {selectedItem.url || 'N/A'}
                                    </span>
                                    <button onClick={() => copyToClipboard(selectedItem.url || 'N/A')} className="modal-copy-btn">📋</button>
                                </div>
                            </div>
                        </div>

                        <div className="modal-actions">
                            <button onClick={() => copyToClipboard(JSON.stringify(selectedItem, null, 2))} className="modal-full-copy-btn">
                                📄 Copy Data Lengkap
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Hidden debug panel that was previously used */}
            {false && selectedItem && console.log('Rendering selected item:', selectedItem) && (
                <div className="item-detail-panel">
                    <h4>Detail Item: {selectedItem.title}</h4>
                    <div className="detail-grid">
                        <div className="detail-row">
                            <strong>Platform:</strong>
                            <span>{selectedItem.platform || 'N/A'}</span>
                            <button onClick={() => copyToClipboard(selectedItem.platform || 'N/A')} className="copy-btn">Copy</button>
                        </div>
                        <div className="detail-row">
                            <strong>Durasi:</strong>
                            <span>{selectedItem.duration ? `${Math.floor(selectedItem.duration / 60)}:${String(selectedItem.duration % 60).padStart(2, '0')}` : 'N/A'}</span>
                            <button onClick={() => copyToClipboard(selectedItem.duration ? `${Math.floor(selectedItem.duration / 60)}:${String(selectedItem.duration % 60).padStart(2, '0')}` : 'N/A')} className="copy-btn">Copy</button>
                        </div>
                        <div className="detail-row">
                            <strong>Judul:</strong>
                            <span>{selectedItem.title || 'N/A'}</span>
                            <button onClick={() => copyToClipboard(selectedItem.title || 'N/A')} className="copy-btn">Copy</button>
                        </div>
                        <div className="detail-row">
                            <strong>Author:</strong>
                            <span>{selectedItem.author || 'N/A'}</span>
                            <button onClick={() => copyToClipboard(selectedItem.author || 'N/A')} className="copy-btn">Copy</button>
                        </div>
                        <div className="detail-row">
                            <strong>URL:</strong>
                            <span>{selectedItem.url || 'N/A'}</span>
                            <button onClick={() => copyToClipboard(selectedItem.url || 'N/A')} className="copy-btn">Copy</button>
                        </div>
                        <div className="detail-row">
                            <strong>Plays/Likes:</strong>
                            <span>{`${selectedItem.play_count || 0} / ${selectedItem.like_count || 0}`}</span>
                            <button onClick={() => copyToClipboard(`${selectedItem.play_count || 0} / ${selectedItem.like_count || 0}`)} className="copy-btn">Copy</button>
                        </div>
                    </div>
                    <div className="full-json-section">
                        <h5>Data Lengkap (JSON):</h5>
                        <textarea
                            readOnly
                            value={JSON.stringify(selectedItem, null, 2)}
                            className="json-textarea"
                        />
                        <button onClick={() => copyToClipboard(JSON.stringify(selectedItem, null, 2))} className="copy-btn full-copy">Copy Semua Data</button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default VideoList;
