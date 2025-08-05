import React from 'react';
import './JsonResultViewer.css';

const JsonResultViewer = ({ content }) => {
  if (!content) {
    return null;
  }

  // Batasi jumlah item yang ditampilkan
  const displayedContent = Array.isArray(content) ? content.slice(0, 6) : content;

  return (
    <div className="json-viewer-container card">
      <h3>Hasil JSON dari Scrape Terbaru</h3>
      <pre className="json-pre">
        {JSON.stringify(displayedContent, null, 2)}
      </pre>
      {Array.isArray(content) && content.length > 6 && (
        <p>Menampilkan 6 dari {content.length} item. Scroll untuk melihat lebih banyak di dalam file JSON.</p>
      )}
    </div>
  );
};

export default JsonResultViewer;