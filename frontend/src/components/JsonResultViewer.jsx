import React from 'react';
import './JsonResultViewer.css';

const JsonResultViewer = ({ content }) => {
  if (!content) {
    return null;
  }

  // Jika content adalah array, tampilkan sebagai list
  if (Array.isArray(content)) {
    const displayedContent = content.slice(0, 6);
    return (
      <div className="json-viewer-container card">
        <h3>Hasil JSON dari Scrape Terbaru</h3>
        <pre className="json-pre">
          {JSON.stringify(displayedContent, null, 2)}
        </pre>
        {content.length > 6 && (
          <p>Menampilkan 6 dari {content.length} item. Scroll untuk melihat lebih banyak di dalam file JSON.</p>
        )}
      </div>
    );
  }

  // Jika content adalah object (single item), tampilkan dalam format readable
  return (
    <div className="json-viewer-container card">
      <h3 style={{ fontSize: '1rem' }}>Informasi Video</h3>
      <div className="item-details">
        <div className="detail-row">
          <strong>ID:</strong> {content.id || 'N/A'}
        </div>
        <div className="detail-row">
          <strong>Title:</strong> {content.title || 'N/A'}
        </div>
        <div className="detail-row">
          <strong>Author:</strong> {content.author || 'N/A'}
        </div>
        <div className="detail-row">
          <strong>URL:</strong>
          {content.url ? (
            <a href={content.url} target="_blank" rel="noopener noreferrer">
              {content.url}
            </a>
          ) : 'N/A'}
        </div>
        <div className="detail-row">
          <strong>Duration:</strong> {content.duration ? `${content.duration}s` : 'N/A'}
        </div>
        {content.thumbnail && (
          <div className="detail-row">
            <strong>Thumbnail:</strong>
            <img src={content.thumbnail} alt="Thumbnail" style={{maxWidth: '100px', maxHeight: '100px'}} />
          </div>
        )}
      </div>
    </div>
  );
};

export default JsonResultViewer;