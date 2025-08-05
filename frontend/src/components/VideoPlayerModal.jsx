import React from 'react';

const VideoPlayerModal = ({ videoUrl, onClose }) => {
    if (!videoUrl) return null;

    return (
        <div style={modalOverlayStyle} onClick={onClose}>
            <div style={modalContentStyle} onClick={(e) => e.stopPropagation()}>
                <button style={closeButtonStyle} onClick={onClose}>X</button>
                <video controls autoPlay style={videoStyle}>
                    <source src={videoUrl} type="video/mp4" />
                    Browser Anda tidak mendukung tag video.
                </video>
            </div>
        </div>
    );
};

// Gaya
const modalOverlayStyle = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
};

const modalContentStyle = {
    position: 'relative',
    backgroundColor: '#1a1a1a',
    padding: '20px',
    borderRadius: '8px',
    maxWidth: '80vw',
    maxHeight: '80vh',
};

const closeButtonStyle = {
    position: 'absolute',
    top: '10px',
    right: '10px',
    background: 'none',
    border: 'none',
    color: 'white',
    fontSize: '1.5rem',
    cursor: 'pointer',
};

const videoStyle = {
    width: '100%',
    maxHeight: 'calc(80vh - 40px)',
};

export default VideoPlayerModal;