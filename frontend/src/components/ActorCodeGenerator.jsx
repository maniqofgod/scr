import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import api from '../api/axiosConfig';
import { FaCode, FaDownload, FaCopy } from 'react-icons/fa';

const ActorCodeGenerator = ({ actor, onClose }) => {
    const [generatedCode, setGeneratedCode] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [activeTab, setActiveTab] = useState('dataParser');

    const generateCode = async () => {
        if (!actor) return;

        setLoading(true);
        setError('');

        try {
            const response = await api.post('/config/generate-code', actor);
            setGeneratedCode(response.data.data.generatedCode);
        } catch (err) {
            setError('Gagal menghasilkan kode: ' + (err.response?.data?.message || err.message));
        } finally {
            setLoading(false);
        }
    };

    const downloadCode = (fileType) => {
        if (!generatedCode || !generatedCode[fileType]) return;

        const code = generatedCode[fileType];
        const blob = new Blob([code], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${actor.platformId}_${fileType}.js`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const copyToClipboard = async (text) => {
        try {
            await navigator.clipboard.writeText(text);
            alert('Kode berhasil disalin ke clipboard!');
        } catch (err) {
            alert('Gagal menyalin kode ke clipboard');
        }
    };

    const tabButtonStyle = (tabName) => ({
        padding: '10px 20px',
        cursor: 'pointer',
        border: 'none',
        borderBottom: activeTab === tabName ? '2px solid #646cff' : '2px solid transparent',
        background: 'none',
        color: activeTab === tabName ? '#fff' : '#aaa',
        fontSize: '16px',
        fontWeight: 500,
        transition: 'all 0.3s',
    });

    const modalContent = (
        <div style={modalOverlayStyle}>
            <div style={{...modalContentStyle, maxWidth: '1200px'}} className="card">
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #444', paddingBottom: '1rem', marginBottom: '1rem'}}>
                    <h2 style={{ color: '#fff', margin: 0 }}>
                        Generator Kode Otomatis - {actor?.displayName || 'Aktor'}
                    </h2>
                    <button onClick={onClose} style={{background: 'none', border: 'none', color: '#fff', fontSize: '24px', cursor: 'pointer'}}>&times;</button>
                </div>

                <div style={{ marginBottom: '2rem' }}>
                    <div style={{ display: 'flex', gap: '10px', marginBottom: '1rem' }}>
                        <button
                            onClick={generateCode}
                            disabled={loading}
                            style={{...buttonPrimaryStyle, opacity: loading ? 0.6 : 1}}
                        >
                            {loading ? 'Menyusun Kode...' : 'Hasilkan Kode'}
                            <FaCode style={{ marginLeft: '8px' }} />
                        </button>
                    </div>

                    {error && <p style={errorStyle}>{error}</p>}

                    {generatedCode && (
                        <div>
                            <h3>Konfigurasi Aktor:</h3>
                            <pre style={codeBlockStyle}>
                                {JSON.stringify(actor, null, 2)}
                            </pre>

                            <h3>Kode yang Dihasilkan:</h3>
                            <div style={{ display: 'flex', gap: '3rem', borderBottom: '1px solid #444', marginBottom: '1.5rem' }}>
                                <button style={tabButtonStyle('dataParser')} onClick={() => setActiveTab('dataParser')}>Data Parser</button>
                                <button style={tabButtonStyle('scrapeWorker')} onClick={() => setActiveTab('scrapeWorker')}>Scrape Worker</button>
                                <button style={tabButtonStyle('ytdlpService')} onClick={() => setActiveTab('ytdlpService')}>YT-DLP Service</button>
                                <button style={tabButtonStyle('previewController')} onClick={() => setActiveTab('previewController')}>Preview Controller</button>
                                <button style={tabButtonStyle('downloaderPage')} onClick={() => setActiveTab('downloaderPage')}>Downloader Page</button>
                                <button style={tabButtonStyle('videoList')} onClick={() => setActiveTab('videoList')}>Video List</button>
                            </div>

                            <div style={{ marginBottom: '1rem' }}>
                                <div style={{ display: 'flex', gap: '10px' }}>
                                    <button
                                        onClick={() => downloadCode(activeTab)}
                                        style={buttonSecondaryStyle}
                                    >
                                        Download <FaDownload style={{ marginLeft: '5px' }} />
                                    </button>
                                    <button
                                        onClick={() => copyToClipboard(generatedCode[activeTab])}
                                        style={buttonSecondaryStyle}
                                    >
                                        Copy <FaCopy style={{ marginLeft: '5px' }} />
                                    </button>
                                </div>
                            </div>

                            <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                <pre style={codeBlockStyle}>
                                    {generatedCode[activeTab]}
                                </pre>
                            </div>
                        </div>
                    )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                    <button onClick={onClose} style={buttonSecondaryStyle}>Tutup</button>
                </div>
            </div>
        </div>
    );

    return ReactDOM.createPortal(modalContent, document.getElementById('modal-root'));
};

// Styles
const modalOverlayStyle = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    zIndex: 1000,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2rem',
};

const modalContentStyle = {
    width: '100%',
    maxHeight: '90%',
    padding: '0',
    borderRadius: '8px',
    overflow: 'hidden',
};

const buttonPrimaryStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '12px 20px',
    border: '1px solid transparent',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 500,
    backgroundColor: '#646cff',
    color: '#fff',
    transition: 'background-color 0.3s'
};

const buttonSecondaryStyle = {
    ...buttonPrimaryStyle,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    color: '#fff',
    border: '1px solid rgba(255, 255, 255, 0.2)'
};

const errorStyle = {
    color: '#ff8c8c',
    fontWeight: 500,
    marginTop: '10px'
};

const codeBlockStyle = {
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    borderRadius: '4px',
    padding: '1rem',
    fontFamily: 'monospace',
    fontSize: '12px',
    color: '#fff',
    whiteSpace: 'pre-wrap',
    wordWrap: 'break-word',
    maxHeight: '300px',
    overflowY: 'auto'
};

export default ActorCodeGenerator;