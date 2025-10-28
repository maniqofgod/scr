import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import api from '../api/axiosConfig';
import { FaPlus, FaEdit, FaTrash, FaSync, FaCopy, FaCode } from 'react-icons/fa'; // Tambahkan FaCode
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { format, parseISO } from 'date-fns';
import ActorCodeGenerator from './ActorCodeGenerator';

const NewActorModal = ({ actor, onClose, onSave }) => {
    const [activeTab, setActiveTab] = useState('dasar');

    const getInitialFormData = () => {
        const defaultStructure = {
            platformId: '',
            displayName: '',
            actorId: '',
            inputKey: 'searchQueries',
            targetLabel: 'URL Channel/Video atau Keyword',
            inputType: 'any',
            resultMapping: {
                 id: '', url: '', webpage_url: '', title: '', duration: '', duration_format: 'seconds',
                 author: '', play_count: '', like_count: '', thumbnail: '', is_video_check: '',
             },
            platformSpecific: {
              urlGeneration: { authorField: '', idField: '', template: '' },
              urlMapping: [],
              titleMapping: [],
              durationMapping: [],
              idMapping: [],
              playCountMapping: [],
              skipIfNoUrl: true,
              dimensionFields: false
            },
            previewSpecific: {
              format: 'bestvideo[height<=720]+bestaudio/best',
              maxDuration: 30,
              enabled: true
            },
            additionalOptions: [],
            downloadOptions: [],
            isActive: true, // Tambahkan isActive dengan default true
        };

        if (actor) {
            const additionalOptions = actor.options 
                ? Object.entries(actor.options).map(([key, opt]) => ({
                    key,
                    label: opt.label,
                    type: opt.type || 'Text',
                    value: opt.default || '',
                    options: opt.options || [],
                  }))
                : [];

            return {
                ...defaultStructure,
                ...actor,
                resultMapping: {
                    ...defaultStructure.resultMapping,
                    ...(actor.mapping || actor.resultMapping || {}),
                    duration_format: (actor.mapping || actor.resultMapping || {}).duration_format || 'seconds',
                },
                platformSpecific: {
                    ...defaultStructure.platformSpecific,
                    ...(actor.platformSpecific || {}),
                },
                previewSpecific: {
                    ...defaultStructure.previewSpecific,
                    ...(actor.previewSpecific || {}),
                },
                additionalOptions,
                downloadOptions: actor.downloadOptions || [],
                isActive: actor.isActive !== undefined ? actor.isActive : true, // Pertahankan status isActive
            };
        }
        
        return {
            ...defaultStructure,
            additionalOptions: [{ key: 'maxResults', label: 'Max Results', type: 'Number', value: 20 }]
        };
    };

    const [formData, setFormData] = useState(getInitialFormData());

    useEffect(() => {
        setFormData(getInitialFormData());
    }, [actor]);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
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
        if (field === 'value' && newOptions[index].type === 'Number') {
            newOptions[index][field] = Number(value);
        } else if (field === 'value' && newOptions[index].type === 'date') {
            newOptions[index][field] = value ? format(value, 'yyyy-MM-dd') : '';
        } else {
            newOptions[index][field] = value;
        }
        setFormData((prev) => ({ ...prev, additionalOptions: newOptions }));
    };

    const addOption = () => {
        setFormData((prev) => ({
            ...prev,
            additionalOptions: [...prev.additionalOptions, { key: '', label: '', type: 'Text', value: '', options: [] }],
        }));
    };

    const removeOption = (index) => {
        const newOptions = formData.additionalOptions.filter((_, i) => i !== index);
        setFormData((prev) => ({ ...prev, additionalOptions: newOptions }));
    };

    // Functions for managing select options within an additional option
    const handleSelectOptionChange = (optionIndex, selectOptIndex, field, value) => {
        const newAdditionalOptions = [...formData.additionalOptions];
        newAdditionalOptions[optionIndex].options[selectOptIndex][field] = value;
        setFormData((prev) => ({ ...prev, additionalOptions: newAdditionalOptions }));
    };

    const addSelectOption = (optionIndex) => {
        const newAdditionalOptions = [...formData.additionalOptions];
        newAdditionalOptions[optionIndex].options.push({ label: '', value: '' });
        setFormData((prev) => ({ ...prev, additionalOptions: newAdditionalOptions }));
    };

    const removeSelectOption = (optionIndex, selectOptIndex) => {
        const newAdditionalOptions = [...formData.additionalOptions];
        newAdditionalOptions[optionIndex].options = newAdditionalOptions[optionIndex].options.filter(
            (_, i) => i !== selectOptIndex
        );
        setFormData((prev) => ({ ...prev, additionalOptions: newAdditionalOptions }));
    };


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
                    <button style={tabButtonStyle('platform')} onClick={() => setActiveTab('platform')}>Platform Specific</button>
                    <button style={tabButtonStyle('preview')} onClick={() => setActiveTab('preview')}>Preview Specific</button>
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
                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{textTransform: 'capitalize', display: 'block', marginBottom: '5px'}}>Input Type</label>
                                <select name="inputType" value={formData.inputType} onChange={handleChange} style={inputStyle}>
                                    <option value="any">Any</option>
                                    <option value="url">URL</option>
                                    <option value="keyword">Keyword</option>
                                    <option value="string">String</option>
                                </select>
                            </div>
                            <div style={{ marginBottom: '10px', gridColumn: '1 / -1' }}>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                                    <input type="checkbox" name="isActive" checked={formData.isActive} onChange={handleChange} style={{ transform: 'scale(1.2)' }} />
                                    Aktor Aktif
                                </label>
                            </div>
                        </div>
                    )}

                    {activeTab === 'mapping' && (
                        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3rem'}}>
                            {Object.keys(formData.resultMapping).filter(key => !key.includes('_format')).map(key => (
                                <div style={{ marginBottom: '1rem' }} key={key}>
                                    <label style={{textTransform: 'capitalize', display: 'block', marginBottom: '5px'}}>{key.replace(/_/g, ' ')}</label>
                                    {key === 'duration' ? (
                                        <div>
                                            <input type="text" name={key} value={formData.resultMapping[key] || ''} onChange={handleMappingChange} style={inputStyle} placeholder="e.g., video.duration" />
                                            <select
                                                name={`${key}_format`}
                                                value={formData.resultMapping[`${key}_format`] || 'seconds'}
                                                onChange={(e) => handleMappingChange({target: {name: `${key}_format`, value: e.target.value}})}
                                                style={{...inputStyle, marginTop: '5px'}}
                                            >
                                                <option value="milliseconds">Milliseconds</option>
                                                <option value="seconds">Seconds</option>
                                                <option value="minutes">Minutes</option>
                                                <option value="timestamp">00:00:00</option>
                                            </select>
                                        </div>
                                    ) : (
                                        <input type="text" name={key} value={formData.resultMapping[key] || ''} onChange={handleMappingChange} style={inputStyle} placeholder="e.g., video.playAddr" />
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    {activeTab === 'platform' && (
                        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3rem'}}>
                            <div style={{ marginBottom: '1rem', gridColumn: '1 / -1' }}>
                                <h4>URL Generation (untuk membuat URL dari author dan ID)</h4>
                                <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr 2fr', gap: '1rem'}}>
                                    <div>
                                        <label style={{display: 'block', marginBottom: '5px'}}>Author Field</label>
                                        <input type="text" value={formData.platformSpecific.urlGeneration.authorField} onChange={(e) => setFormData(prev => ({
                                            ...prev,
                                            platformSpecific: {
                                                ...prev.platformSpecific,
                                                urlGeneration: { ...prev.platformSpecific.urlGeneration, authorField: e.target.value }
                                            }
                                        }))} style={inputStyle} placeholder="e.g., author.uniqueId" />
                                    </div>
                                    <div>
                                        <label style={{display: 'block', marginBottom: '5px'}}>ID Field</label>
                                        <input type="text" value={formData.platformSpecific.urlGeneration.idField} onChange={(e) => setFormData(prev => ({
                                            ...prev,
                                            platformSpecific: {
                                                ...prev.platformSpecific,
                                                urlGeneration: { ...prev.platformSpecific.urlGeneration, idField: e.target.value }
                                            }
                                        }))} style={inputStyle} placeholder="e.g., id" />
                                    </div>
                                    <div>
                                        <label style={{display: 'block', marginBottom: '5px'}}>URL Template</label>
                                        <input type="text" value={formData.platformSpecific.urlGeneration.template} onChange={(e) => setFormData(prev => ({
                                            ...prev,
                                            platformSpecific: {
                                                ...prev.platformSpecific,
                                                urlGeneration: { ...prev.platformSpecific.urlGeneration, template: e.target.value }
                                            }
                                        }))} style={inputStyle} placeholder="https://example.com/@{author}/video/{id}" />
                                    </div>
                                </div>
                            </div>

                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{display: 'block', marginBottom: '5px'}}>URL Mapping (fallback URLs)</label>
                                <textarea
                                    value={formData.platformSpecific.urlMapping.join('\n')}
                                    onChange={(e) => setFormData(prev => ({
                                        ...prev,
                                        platformSpecific: {
                                            ...prev.platformSpecific,
                                            urlMapping: e.target.value.split('\n').filter(line => line.trim())
                                        }
                                    }))}
                                    style={{...inputStyle, minHeight: '80px', resize: 'vertical'}}
                                    placeholder="topLevelUrl&#10;topLevelReelUrl&#10;video.playable_url_hd"
                                />
                            </div>

                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{display: 'block', marginBottom: '5px'}}>Title Mapping</label>
                                <textarea
                                    value={formData.platformSpecific.titleMapping.join('\n')}
                                    onChange={(e) => setFormData(prev => ({
                                        ...prev,
                                        platformSpecific: {
                                            ...prev.platformSpecific,
                                            titleMapping: e.target.value.split('\n').filter(line => line.trim())
                                        }
                                    }))}
                                    style={{...inputStyle, minHeight: '80px', resize: 'vertical'}}
                                    placeholder="message.text&#10;description"
                                />
                            </div>

                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{display: 'block', marginBottom: '5px'}}>Duration Mapping</label>
                                <textarea
                                    value={formData.platformSpecific.durationMapping.join('\n')}
                                    onChange={(e) => setFormData(prev => ({
                                        ...prev,
                                        platformSpecific: {
                                            ...prev.platformSpecific,
                                            durationMapping: e.target.value.split('\n').filter(line => line.trim())
                                        }
                                    }))}
                                    style={{...inputStyle, minHeight: '80px', resize: 'vertical'}}
                                    placeholder="playback_video.length_in_second&#10;video.playable_duration_in_ms"
                                />
                            </div>

                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{display: 'block', marginBottom: '5px'}}>ID Mapping</label>
                                <textarea
                                    value={formData.platformSpecific.idMapping.join('\n')}
                                    onChange={(e) => setFormData(prev => ({
                                        ...prev,
                                        platformSpecific: {
                                            ...prev.platformSpecific,
                                            idMapping: e.target.value.split('\n').filter(line => line.trim())
                                        }
                                    }))}
                                    style={{...inputStyle, minHeight: '80px', resize: 'vertical'}}
                                    placeholder="post_id&#10;id"
                                />
                            </div>

                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{display: 'block', marginBottom: '5px'}}>Play Count Mapping</label>
                                <textarea
                                    value={formData.platformSpecific.playCountMapping.join('\n')}
                                    onChange={(e) => setFormData(prev => ({
                                        ...prev,
                                        platformSpecific: {
                                            ...prev.platformSpecific,
                                            playCountMapping: e.target.value.split('\n').filter(line => line.trim())
                                        }
                                    }))}
                                    style={{...inputStyle, minHeight: '80px', resize: 'vertical'}}
                                    placeholder="playCountRounded&#10;play_count"
                                />
                            </div>

                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{display: 'flex', alignItems: 'center', gap: '10px'}}>
                                    <input
                                        type="checkbox"
                                        checked={formData.platformSpecific.skipIfNoUrl}
                                        onChange={(e) => setFormData(prev => ({
                                            ...prev,
                                            platformSpecific: { ...prev.platformSpecific, skipIfNoUrl: e.target.checked }
                                        }))}
                                        style={{ transform: 'scale(1.2)' }}
                                    />
                                    Skip jika tidak ada URL
                                </label>
                            </div>

                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{display: 'flex', alignItems: 'center', gap: '10px'}}>
                                    <input
                                        type="checkbox"
                                        checked={formData.platformSpecific.dimensionFields}
                                        onChange={(e) => setFormData(prev => ({
                                            ...prev,
                                            platformSpecific: { ...prev.platformSpecific, dimensionFields: e.target.checked }
                                        }))}
                                        style={{ transform: 'scale(1.2)' }}
                                    />
                                    Ekstrak dimensi video (height/width)
                                </label>
                            </div>
                        </div>
                    )}

                    {activeTab === 'preview' && (
                        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3rem'}}>
                            <div style={{ marginBottom: '1rem', gridColumn: '1 / -1' }}>
                                <h4>Konfigurasi Preview Video</h4>
                                <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem'}}>
                                    <div>
                                        <label style={{display: 'block', marginBottom: '5px'}}>Format Preview</label>
                                        <input type="text" value={formData.previewSpecific.format} onChange={(e) => setFormData(prev => ({
                                            ...prev,
                                            previewSpecific: { ...prev.previewSpecific, format: e.target.value }
                                        }))} style={inputStyle} placeholder="bestvideo[height<=720]+bestaudio/best" />
                                        <small style={{color: 'rgba(255,255,255,0.6)', fontSize: '12px'}}>
                                            Format yt-dlp untuk preview (720p default)
                                        </small>
                                    </div>
                                    <div>
                                        <label style={{display: 'block', marginBottom: '5px'}}>Max Duration (detik)</label>
                                        <input type="number" value={formData.previewSpecific.maxDuration} onChange={(e) => setFormData(prev => ({
                                            ...prev,
                                            previewSpecific: { ...prev.previewSpecific, maxDuration: parseInt(e.target.value) }
                                        }))} style={inputStyle} placeholder="30" min="10" max="120" />
                                        <small style={{color: 'rgba(255,255,255,0.6)', fontSize: '12px'}}>
                                            Durasi maksimal preview dalam detik
                                        </small>
                                    </div>
                                </div>
                            </div>

                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{display: 'flex', alignItems: 'center', gap: '10px'}}>
                                    <input
                                        type="checkbox"
                                        checked={formData.previewSpecific.enabled}
                                        onChange={(e) => setFormData(prev => ({
                                            ...prev,
                                            previewSpecific: { ...prev.previewSpecific, enabled: e.target.checked }
                                        }))}
                                        style={{ transform: 'scale(1.2)' }}
                                    />
                                    Enable Preview
                                </label>
                                <small style={{color: 'rgba(255,255,255,0.6)', fontSize: '12px', display: 'block', marginTop: '5px'}}>
                                    Aktifkan preview video untuk platform ini
                                </small>
                            </div>

                            <div style={{ marginBottom: '1rem', gridColumn: '1 / -1' }}>
                                <h5>Format Preview Populer:</h5>
                                <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '10px'}}>
                                    <button type="button" onClick={() => setFormData(prev => ({
                                        ...prev,
                                        previewSpecific: { ...prev.previewSpecific, format: 'bestvideo[height<=480]+bestaudio/best' }
                                    }))} style={{...buttonSecondaryStyle, fontSize: '12px', padding: '8px'}}>
                                        480p Preview
                                    </button>
                                    <button type="button" onClick={() => setFormData(prev => ({
                                        ...prev,
                                        previewSpecific: { ...prev.previewSpecific, format: 'bestvideo[height<=720]+bestaudio/best' }
                                    }))} style={{...buttonSecondaryStyle, fontSize: '12px', padding: '8px'}}>
                                        720p Preview
                                    </button>
                                    <button type="button" onClick={() => setFormData(prev => ({
                                        ...prev,
                                        previewSpecific: { ...prev.previewSpecific, format: 'worstaudio+worstvideo' }
                                    }))} style={{...buttonSecondaryStyle, fontSize: '12px', padding: '8px'}}>
                                        Low Quality
                                    </button>
                                    <button type="button" onClick={() => setFormData(prev => ({
                                        ...prev,
                                        previewSpecific: { ...prev.previewSpecific, format: 'bestaudio' }
                                    }))} style={{...buttonSecondaryStyle, fontSize: '12px', padding: '8px'}}>
                                        Audio Only
                                    </button>
                                </div>
                            </div>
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
                                            <select value={option.type} onChange={(e) => handleOptionChange(index, 'type', e.target.value)} style={inputStyle}>
                                                <option>Text</option>
                                                <option>Number</option>
                                                <option>Boolean</option>
                                                <option>select</option>
                                                <option>date</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label style={{textTransform: 'capitalize', display: 'block', marginBottom: '5px'}}>Default Value</label>
                                            {option.type === 'select' ? (
                                                <select value={option.value} onChange={(e) => handleOptionChange(index, 'value', e.target.value)} style={inputStyle}>
                                                    {option.options.map((opt) => (
                                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                                    ))}
                                                </select>
                                            ) : option.type === 'date' ? (
                                                <DatePicker
                                                    selected={option.value ? parseISO(option.value) : null}
                                                    onChange={(date) => handleOptionChange(index, 'value', date)}
                                                    dateFormat="dd/MM/yyyy"
                                                    placeholderText="dd/mm/yyyy"
                                                    className="date-picker-input"
                                                    style={inputStyle}
                                                />
                                            ) : (
                                                <input type={option.type === 'Number' ? 'number' : 'text'} value={option.value} onChange={(e) => handleOptionChange(index, 'value', e.target.value)} placeholder="Value" style={inputStyle} />
                                            )}
                                        </div>
                                        {option.type === 'select' && (
                                            <div style={{ gridColumn: '1 / -1', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1rem', marginTop: '1rem' }}>
                                                <label style={{textTransform: 'capitalize', display: 'block', marginBottom: '5px'}}>Opsi Pilihan</label>
                                                {option.options.map((selectOpt, selectOptIndex) => (
                                                    <div key={selectOptIndex} style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                                                        <input
                                                            type="text"
                                                            value={selectOpt.label}
                                                            onChange={(e) => handleSelectOptionChange(index, selectOptIndex, 'label', e.target.value)}
                                                            placeholder="Label Opsi"
                                                            style={{...inputStyle, flex: 1}}
                                                        />
                                                        <input
                                                            type="text"
                                                            value={selectOpt.value}
                                                            onChange={(e) => handleSelectOptionChange(index, selectOptIndex, 'value', e.target.value)}
                                                            placeholder="Nilai Opsi"
                                                            style={{...inputStyle, flex: 1}}
                                                        />
                                                        <button type="button" onClick={() => removeSelectOption(index, selectOptIndex)} style={{...deleteButtonStyle, padding: '8px 12px'}}>Hapus</button>
                                                    </div>
                                                ))}
                                                <button type="button" onClick={() => addSelectOption(index)} style={{...buttonSecondaryStyle, marginTop: '10px'}}>
                                                    <FaPlus style={{ marginRight: '8px' }} /> Tambah Opsi Pilihan
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                    <div style={{marginTop: '1rem', textAlign: 'right'}}>
                                        <button type="button" onClick={() => removeOption(index)} style={{...deleteButtonStyle, padding: '8px'}}>Hapus Opsi</button>
                                    </div>
                                </div>
                            ))}
                            <button type="button" onClick={addOption} style={{...buttonSecondaryStyle, marginTop: '10px'}}>
                                <FaPlus style={{ marginRight: '8px' }} /> Tambah Opsi
                            </button>
                        </div>
                    )}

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
                                <FaPlus style={{ marginRight: '8px' }} /> Tambah Opsi Unduhan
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
    const [isCodeGeneratorOpen, setIsCodeGeneratorOpen] = useState(false);
    const [editingActor, setEditingActor] = useState(null);
    const [codeGeneratorActor, setCodeGeneratorActor] = useState(null);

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

    const handleOpenCodeGenerator = (actor) => {
        setCodeGeneratorActor(actor);
        setIsCodeGeneratorOpen(true);
    };

    const handleCloseCodeGenerator = () => {
        setIsCodeGeneratorOpen(false);
        setCodeGeneratorActor(null);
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
                    ...(opt.type === 'select' && { options: opt.options }),
                };
            }
            return acc;
        }, {});

        const actorToSave = {
            ...actorData,
            options,
            mapping: actorData.resultMapping,
            platformSpecific: actorData.platformSpecific,
            previewSpecific: actorData.previewSpecific,
            downloadOptions: actorData.downloadOptions,
            isActive: actorData.isActive, // Pastikan isActive disertakan
        };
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

    const handleCloneActor = async (platformId) => {
        if (window.confirm(`Apakah Anda yakin ingin mengkloning aktor dengan ID: ${platformId}?`)) {
            try {
                await api.post(`/admin/apify-config/clone/${platformId}`);
                fetchConfig();
            } catch (err) {
                setError('Gagal mengkloning aktor.');
            }
        }
    };

    const handleToggleActive = async (platformId, currentStatus) => {
        try {
            await api.put(`/admin/apify-config/toggle-active/${platformId}`, { isActive: !currentStatus });
            fetchConfig();
        } catch (err) {
            setError('Gagal mengubah status aktif aktor.');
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
                            <th style={thStyle}>Status</th> {/* Kolom Status baru */}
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
                                    <label className="switch">
                                        <input
                                            type="checkbox"
                                            checked={actor.isActive}
                                            onChange={() => handleToggleActive(actor.platformId, actor.isActive)}
                                        />
                                        <span className="slider round"></span>
                                    </label>
                                </td>
                                <td style={tdStyle}>
                                    <button onClick={() => handleOpenModal(actor)} style={editButtonStyle}><FaEdit /> Edit</button>
                                    <button onClick={() => handleOpenCodeGenerator(actor)} style={{...buttonSecondaryStyle, marginRight: '8px'}}><FaCode /> Generate Code</button>
                                    <button onClick={() => handleCloneActor(actor.platformId)} style={{...buttonSecondaryStyle, marginRight: '8px'}}><FaCopy /> Kloning</button>
                                    <button onClick={() => handleDeleteActor(actor.platformId)} style={deleteButtonStyle}><FaTrash /> Hapus</button>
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
            {isCodeGeneratorOpen && <ActorCodeGenerator actor={codeGeneratorActor} onClose={handleCloseCodeGenerator} />}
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