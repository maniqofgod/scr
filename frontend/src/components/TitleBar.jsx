import React from 'react';
import './TitleBar.css';

const TitleBar = () => {
  // Check if running in Electron
  const isElectron = typeof window !== 'undefined' && window.electronAPI;

  const handleMinimize = () => {
    if (isElectron) {
      window.electronAPI.minimizeWindow();
    }
  };

  const handleMaximize = () => {
    if (isElectron) {
      window.electronAPI.maximizeWindow();
    }
  };

  const handleClose = () => {
    if (isElectron) {
      window.electronAPI.closeWindow();
    }
  };

  // Only show title bar in Electron
  if (!isElectron) {
    return null;
  }

  return (
    <div className="title-bar">
      <div className="title-bar-content">
        <span className="title">Video Scraper & Downloader</span>
        <div className="title-bar-controls">
          <button className="title-bar-button minimize" onClick={handleMinimize}>
            ─
          </button>
          <button className="title-bar-button maximize" onClick={handleMaximize}>
            □
          </button>
          <button className="title-bar-button close" onClick={handleClose}>
            ✕
          </button>
        </div>
      </div>
    </div>
  );
};

export default TitleBar;