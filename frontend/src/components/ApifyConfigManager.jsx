import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import api from '../api/axiosConfig';
import { FaPlus, FaEdit, FaTrash, FaSync } from 'react-icons/fa';

const NewActorModal = ({ actor, onClose, onSave }) => {
    const [activeTab, setActiveTab] = useState('dasar');

    const getInitialFormData = () => {
        const defaultStructure = {
            platformId: '',
            displayName: '',
            actorId: '',
            inputKey: 'startUrls',
            targetLabel: 'url',
            resultMapping: {
                id: '', url: '', webpage_url: '', title: '', duration: '', 
                author: '', play_count: '', like_count: '', is_video_check: '',
            },
            additionalOptions: [],
            downloadOptions: [],
        };

        if (actor) {
            const additionalOptions = actor.options 
                ? Object.entries(actor.options).map(([key, opt]) => ({
                    key,
                    label: opt.label,
                    type: opt.type || 'Text',
                    value: opt.default || '',
                  }))
                : [];

            return {
                ...defaultStructure,
                ...actor,
                resultMapping: {
                    ...defaultStructure.resultMapping,
                    ...(actor.mapping || actor.resultMapping || {}),
                },
                additionalOptions,
                downloadOptions: actor.downloadOptions || [],
            };
        }
        
        return {
            ...defaultStructure,
            additionalOptions: [{ key: 'resultsLimit', label: 'Max Results', type: 'Number', value: 20 }]
        };
    };

    const [formData, setFormData] = useState(getInitialFormData());

    useEffect(() => {
        setFormData(getInitialFormData());
    }, [actor]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleMappingChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            resultMapping: { ...prev.resultMapping, [name]: value },
        }));
    };

    const handleOptionChange = (index, field, value) => {
        const newOptions = [...formData.additionalOptions];
        newOptions[index][field] = value;
        setFormData((prev) => ({ ...prev, additionalOptions: newOptions }));
    };

    const addOption = () => {
        setFormData((prev) => ({
            ...prev,
            additionalOptions: [...prev.additionalOptions, { key: '', label: '', type: 'Text', value: '' }],
        }));
    };

    const removeOption = (index) => {
        const newOptions = formData.additionalOptions.filter((_, i) => i !== index);
    const handleDownloadOptionChange = (index, field, value) => {
        const newOptions = [...formData.downloadOptions];
        newOptions[index][field] = value;
        setFormData((prev) => ({ ...prev, downloadOptions: newOptions }));
    };

    const addDownloadOption = () => {
        setFormData((prev) => ({
            ...prev,
            downloadOptions: [...prev.downloadOptions, { label: '', value: '' }],
        }));
    };

    const removeDownloadOption = (index) => {
        const newOptions = formData.downloadOptions.filter((_, i) => i !== index);
        setFormData((prev) => ({ ...prev, downloadOptions: newOptions }));
    };

        setFormData((prev) => ({ ...prev, additionalOptions: newOptions }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(formData);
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
            <div style={{...modalContentStyle, maxWidth: '900px'}} className="card">
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #444', paddingBottom: '1rem', marginBottom: '1rem'}}>
                    <h2 style={{ color: '#fff', margin: 0 }}>{actor ? 'Edit Aktor' : 'Tambah Aktor Baru'}</h2>
                    <button onClick={onClose} style={{background: 'none', border: 'none', color: '#fff', fontSize: '24px', cursor: 'pointer'}}>&times;</button>
                </div>
                
                <div style={{ display: 'flex', gap: '3rem', borderBottom: '1px solid #444', marginBottom: '1.5rem' }}>
                    <button style={tabButtonStyle('dasar')} onClick={() => setActiveTab('dasar')}>Dasar</button>
                    <button style={tabButtonStyle('mapping')} onClick={() => setActiveTab('mapping')}>Mapping Hasil</button>
                    <button style={tabButtonStyle('opsi')} onClick={() => setActiveTab('opsi')}>Opsi Tambahan</button>
                    <button style={tabButtonStyle('download')} onClick={() => setActiveTab('download')}>Opsi Unduhan</button>
                </div>

                <form onSubmit={handleSubmit} style={{maxHeight: '60vh', overflowY: 'auto', padding: '0.5rem'}}>
                    {activeTab === 'dasar' && (
                        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3rem'}}>
                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{textTransform: 'capitalize', display: 'block', marginBottom: '5px'}}>Platform ID</label>
                                <input type="text" name="platformId" value={formData.platformId} onChange={handleChange} style={inputStyle} required />
                            </div>
                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{textTransform: 'capitalize', display: 'block', marginBottom: '5px'}}>Display Name</label>
                                <input type="text" name="displayName" value={formData.displayName} onChange={handleChange} style={inputStyle} required />
                            </div>
                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{textTransform: 'capitalize', display: 'block', marginBottom: '5px'}}>Actor ID</label>
                                <input type="text" name="actorId" value={formData.actorId} onChange={handleChange} style={inputStyle} required />
                            </div>
                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{textTransform: 'capitalize', display: 'block', marginBottom: '5px'}}>Input Key</label>
                                <input type="text" name="inputKey" value={formData.inputKey} onChange={handleChange} style={inputStyle} />
                            </div>
                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{textTransform: 'capitalize', display: 'block', marginBottom: '5px'}}>Target Label</label>
                                <input type="text" name="targetLabel" value={formData.targetLabel} onChange={handleChange} style={inputStyle} />
                            </div>
                        </div>
                    )}

                    {activeTab === 'mapping' && (
                        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3rem'}}>
                            {Object.keys(formData.resultMapping).map(key => (
                                <div style={{ marginBottom: '1rem' }} key={key}>
                                    <label style={{textTransform: 'capitalize', display: 'block', marginBottom: '5px'}}>{key.replace(/_/g, ' ')}</label>
                                    <input type="text" name={key} value={formData.resultMapping[key] || ''} onChange={handleMappingChange} style={inputStyle} placeholder="e.g., video.playAddr" />
                                </div>
                            ))}
                        </div>
                    )}

                    {activeTab === 'opsi' && (
                        <div>
                            {formData.additionalOptions.map((option, index) => (
                                <div key={index} style={{ border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '1rem', marginBottom: '1rem' }}>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3rem' }}>
                                        <div>
                                            <label style={{textTransform: 'capitalize', display: 'block', marginBottom: '5px'}}>Key</label>
                                            <input type="text" value={option.key} onChange={(e) => handleOptionChange(index, 'key', e.target.value)} placeholder="Key" style={inputStyle} />
                                        </div>
                                        <div>
                                            <label style={{textTransform: 'capitalize', display: 'block', marginBottom: '5px'}}>Label</label>
                                            <input type="text" value={option.label} onChange={(e) => handleOptionChange(index, 'label', e.target.value)} placeholder="Label" style={inputStyle} />
                                        </div>
                                        <div>
                                            <label style={{textTransform: 'capitalize', display: 'block', marginBottom: '5px'}}>Type</label>
                    {activeTab === 'download' && (
                        <div>
                            {formData.downloadOptions.map((option, index) => (
                                <div key={index} style={{ border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '1rem', marginBottom: '1rem' }}>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3rem' }}>
                                        <div>
                                            <label style={{textTransform: 'capitalize', display: 'block', marginBottom: '5px'}}>Label</label>
                                            <input type="text" value={option.label} onChange={(e) => handleDownloadOptionChange(index, 'label', e.target.value)} placeholder="Label" style={inputStyle} />
                                        </div>
                                        <div>
                                            <label style={{textTransform: 'capitalize', display: 'block', marginBottom: '5px'}}>Value</label>
                                            <input type="text" value={option.value} onChange={(e) => handleDownloadOptionChange(index, 'value', e.target.value)} placeholder="Value" style={inputStyle} />
                                        </div>
                                    </div>
                                    <div style={{marginTop: '1rem', textAlign: 'right'}}>
                                        <button type="button" onClick={() => removeDownloadOption(index)} style={{...deleteButtonStyle, padding: '8px'}}>Hapus Opsi</button>
                                    </div>
                                </div>
                            ))}
                            <button type="button" onClick={addDownloadOption} style={{...buttonSecondaryStyle, marginTop: '10px'}}>
                                + Tambah Opsi Unduhan
                            </button>
                        </div>
                    )}

                                            <select value={option.type} onChange={(e) => handleOptionChange(index, 'type', e.target.value)} style={inputStyle}>
                                                <option>Text</option>
                                                <option>Number</option>
                                                <option>Boolean</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label style={{textTransform: 'capitalize', display: 'block', marginBottom: '5px'}}>Value</label>
                                            <input type={option.type === 'Number' ? 'number' : 'text'} value={option.value} onChange={(e) => handleOptionChange(index, 'value', e.target.value)} placeholder="Value" style={inputStyle} />
                                        </div>
                                    </div>
                                    <div style={{marginTop: '1rem', textAlign: 'right'}}>
                                        <button type="button" onClick={() => removeOption(index)} style={{...deleteButtonStyle, padding: '8px'}}>Hapus Opsi</button>
                                    </div>
                                </div>
                            ))}
                            <button type="button" onClick={addOption} style={{...buttonSecondaryStyle, marginTop: '10px'}}>
                                + Tambah Opsi
                            </button>
                        </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '2rem', paddingTop: '1rem', borderTop: '1px solid #444' }}>
                        <button type="button" onClick={onClose} style={buttonSecondaryStyle}>Batal</button>
                        <button type="submit" style={buttonPrimaryStyle}>Simpan</button>
                    </div>
                </form>
            </div>
        </div>
    );

    return ReactDOM.createPortal(modalContent, document.getElementById('modal-root'));
};


const ApifyConfigManager = () => {
    const [actors, setActors] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingActor, setEditingActor] = useState(null);

    const fetchConfig = async () => {
        setLoading(true);
        try {
            const response = await api.get('/config/apify-config');
            setActors(response.data);
            setError('');
        } catch (err) {
            setError('Gagal memuat konfigurasi Apify.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchConfig();
    }, []);

    const handleOpenModal = (actor = null) => {
        setEditingActor(actor);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingActor(null);
    };

    const handleSaveConfig = async (updatedActors) => {
        try {
            await api.post('/admin/apify-config', updatedActors);
            fetchConfig(); 
        } catch (err) {
            setError('Gagal menyimpan konfigurasi.');
        }
    };

    const handleSaveActor = async (actorData) => {
        const options = actorData.additionalOptions.reduce((acc, opt) => {
            if (opt.key) {
                acc[opt.key] = {
                    label: opt.label,
                    type: opt.type,
                    default: opt.value,
                };
            }
            return acc;
        }, {});

        const actorToSave = { ...actorData, options, mapping: actorData.resultMapping, downloadOptions: actorData.downloadOptions };
        delete actorToSave.additionalOptions;
        delete actorToSave.resultMapping;
        delete actorToSave.__v; // Hapus field yang tidak perlu
        delete actorToSave._id;  // Hapus field yang tidak perlu

        let updatedActors;
        if (editingActor) {
            updatedActors = actors.map(actor => actor.platformId === actorToSave.platformId ? actorToSave : actor);
        } else {
            if (actors.some(actor => actor.platformId === actorToSave.platformId)) {
                alert('Platform ID sudah ada. Harap gunakan ID yang unik.');
                return;
            }
            updatedActors = [...actors, actorToSave];
        }
        
        await handleSaveConfig(updatedActors);
        handleCloseModal();
    };
    
    const handleDeleteActor = async (platformId) => {
        if (window.confirm(`Apakah Anda yakin ingin menghapus aktor dengan ID: ${platformId}?`)) {
            const updatedActors = actors.filter(actor => actor.platformId !== platformId);
            await handleSaveConfig(updatedActors);
        }
    };

    const handleRefreshDownloader = () => {
        // Kirim event kustom
        window.dispatchEvent(new CustomEvent('refreshActorConfig'));
        alert('Sinyal refresh telah dikirim ke halaman Downloader.');
    };

    return (
        <div className="card">
            <div style={headerStyle}>
                <h3 style={cardTitleStyle}>Manajemen Konfigurasi Aktor Apify</h3>
                <div>
                    <button onClick={handleRefreshDownloader} style={{...buttonSecondaryStyle, marginRight: '10px'}}>
                        <FaSync style={{ marginRight: '8px' }} />
                        Refresh Downloader
                    </button>
                    <button onClick={() => handleOpenModal()} style={buttonPrimaryStyle}>
                        <FaPlus style={{ marginRight: '8px' }} />
                        Tambah Aktor
                    </button>
                </div>
            </div>
            
            {loading && <p>Memuat...</p>}
            {error && <p style={errorStyle}>{error}</p>}

            <div style={tableWrapperStyle}>
                <table style={tableStyle}>
                    <thead>
                        <tr>
                            <th style={thStyle}>Platform ID</th>
                            <th style={thStyle}>Display Name</th>
                            <th style={thStyle}>Actor ID</th>
                            <th style={thStyle}>Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        {actors.map(actor => (
                            <tr key={actor.platformId}>
                                <td style={tdStyle}>{actor.platformId}</td>
                                <td style={tdStyle}>{actor.displayName}</td>
                                <td style={tdStyle}>{actor.actorId}</td>
                                <td style={tdStyle}>
                                    <button onClick={() => handleOpenModal(actor)} style={editButtonStyle}>
                                        <FaEdit /> Edit
                                    </button>
                                    <button onClick={() => handleDeleteActor(actor.platformId)} style={deleteButtonStyle}>
                                        <FaTrash /> Hapus
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <p style={footerTextStyle}>
                Penting: Setelah menyimpan, klik "Refresh Downloader" agar halaman Downloader menggunakan setelan terbaru.
            </p>

            {isModalOpen && <NewActorModal actor={editingActor} onClose={handleCloseModal} onSave={handleSaveActor} />}
        </div>
    );
};

// Styles
const cardTitleStyle = { margin: 0, fontSize: '18px', fontWeight: 600, color: '#fff' };
const headerStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' };
const tableWrapperStyle = { overflowX: 'auto', marginTop: '16px', backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: '8px' };
const tableStyle = { width: '100%', borderCollapse: 'collapse' };
const thStyle = { padding: '12px', textAlign: 'left', borderBottom: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.05)', fontWeight: 600 };
const tdStyle = { padding: '12px', textAlign: 'left', borderBottom: '1px solid rgba(255,255,255,0.1)', verticalAlign: 'middle' };
const errorStyle = { color: '#ff8c8c', fontWeight: 500 };
const footerTextStyle = { color: 'rgba(255,255,255,0.6)', fontSize: '12px', marginTop: '16px' };
const inputStyle = { width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.2)', backgroundColor: 'rgba(0, 0, 0, 0.2)', color: '#fff', fontSize: '14px' };

const buttonBase = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '8px 16px', border: '1px solid transparent', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: 500, margin: '0 4px', transition: 'background-color 0.3s' };
const buttonPrimaryStyle = { ...buttonBase, backgroundColor: '#646cff', color: '#fff' };
const buttonSecondaryStyle = { ...buttonBase, backgroundColor: 'rgba(255, 255, 255, 0.1)', color: '#fff', border: '1px solid rgba(255, 255, 255, 0.2)' };
const editButtonStyle = { ...buttonSecondaryStyle, padding: '8px 12px', marginRight: '8px' };
const deleteButtonStyle = { ...buttonBase, color: '#ff4d4f', borderColor: 'rgba(255, 77, 79, 0.5)', backgroundColor: 'rgba(255, 77, 79, 0.2)', padding: '8px 12px' };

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
    maxHeight: '100%',
    padding: '0',
    borderRadius: '8px',
    overflow: 'hidden',
};

export default ApifyConfigManager;