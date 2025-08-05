import React, { useState, useEffect } from 'react';
import api from '../api/axiosConfig';
import TaskList from './TaskList';
import ApiKeyManager from './ApiKeyManager';
import './ScrapeForm.css';

const ScrapeForm = ({ onStart, loading, tasks, error, onCancelTask, onDeleteTask }) => {
  const [platform, setPlatform] = useState('');
  const [target, setTarget] = useState('');
  const [actors, setActors] = useState([]);
  const [additionalOptions, setAdditionalOptions] = useState({});

  useEffect(() => {
    const fetchActors = async () => {
      try {
        // Menggunakan endpoint baru yang dapat diakses semua pengguna
        const response = await api.get('/scrape/config');
        setActors(response.data);
        if (response.data.length > 0) {
            setPlatform(response.data[0].platformId);
        }
      } catch (err) {
        console.error("Gagal memuat aktor:", err);
      }
    };
    fetchActors();
  }, []);

  useEffect(() => {
    const selectedActor = actors.find(actor => actor.platformId === platform);
    if (selectedActor && selectedActor.options) {
      const initialOptions = {};
      Object.entries(selectedActor.options).forEach(([key, opt]) => {
        initialOptions[key] = opt.type === 'number' ? Number(opt.default) : opt.default;
      });
      setAdditionalOptions(initialOptions);
    } else {
      setAdditionalOptions({});
    }
  }, [platform, actors]);

  const handleOptionChange = (key, value, type) => {
    setAdditionalOptions(prev => ({
      ...prev,
      [key]: type === 'number' ? Number(value) : value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const selectedActor = actors.find(actor => actor.platformId === platform);
    if (!selectedActor) {
        alert("Platform scraper tidak valid.");
        return;
    }
    
    const isUrl = (str) => /^(https?:\/\/|www\.)/i.test(str);
    let inputKey;
    let scrapeType;

    if (selectedActor.inputType === 'url') {
        if (!isUrl(target)) {
            alert(`Input untuk ${selectedActor.displayName} harus berupa URL.`);
            return;
        }
        inputKey = selectedActor.inputKeys.url;
        scrapeType = 'url';
    } else if (selectedActor.inputType === 'keyword') {
        inputKey = selectedActor.inputKeys.keyword;
        scrapeType = 'keyword';
    } else { // 'any'
        if (isUrl(target)) {
            inputKey = selectedActor.inputKeys.url;
            scrapeType = 'url';
        } else {
            inputKey = selectedActor.inputKeys.keyword;
            scrapeType = 'keyword';
        }
    }

    if (!inputKey) {
        // Fallback untuk konfigurasi lama atau tidak lengkap
        inputKey = selectedActor.inputKey || 'startUrls';
    }

    if (!target.trim()) {
        alert("Target tidak boleh kosong.");
        return;
    }

    const input = {
      [inputKey]: [target],
      ...additionalOptions,
    };
    
    console.log("Mengirim input dari frontend:", JSON.stringify(input, null, 2));

    const platformInfo = {
        platformId: selectedActor.platformId,
        displayName: selectedActor.displayName,
        scrapeType: scrapeType,
    };

    onStart(selectedActor.actorId, input, platformInfo);
  };

  const renderAdditionalOptions = () => {
    const selectedActor = actors.find(actor => actor.platformId === platform);
    if (!selectedActor || !selectedActor.options) {
      return null;
    }

    const optionsToRender = Object.entries(selectedActor.options).map(([key, opt]) => ({
        key,
        label: opt.label,
        type: opt.type || 'Text',
    }));

    if (optionsToRender.length === 0) {
        return null;
    }

    return (
      <>
        <h4>Opsi Tambahan</h4>
        <div className="options-grid">
          {optionsToRender.map(option => (
            <div className="input-row" key={option.key}>
              <label>{option.label}:</label>
              <input
                type={option.type === 'number' ? 'number' : 'text'}
                value={additionalOptions[option.key] ?? ''}
                onChange={e => handleOptionChange(option.key, e.target.value, option.type)}
              />
            </div>
          ))}
        </div>
      </>
    );
  };

  return (
    <div className="scrape-form-wrapper">
      <ApiKeyManager />

      <form onSubmit={handleSubmit} className="card">
        <div className="input-row">
          <label>Platform:</label>
          <select value={platform} onChange={e => setPlatform(e.target.value)}>
            {actors.map(actor => (
                <option key={actor.platformId} value={actor.platformId}>{actor.displayName}</option>
            ))}
          </select>
        </div>
        <div className="input-row">
          <label>{actors.find(a => a.platformId === platform)?.targetLabel || 'Target'}:</label>
          <input type="text" placeholder="Masukkan target..." value={target} onChange={e => setTarget(e.target.value)} />
        </div>
        
        {renderAdditionalOptions()}

        <div className="form-actions">
            <button type="submit" disabled={loading} className="button-base button-primary">
              {loading ? 'Memulai...' : 'Mulai Scraping'}
            </button>
        </div>
      </form>

      <div className="task-list-container">
        <TaskList tasks={tasks} onCancel={onCancelTask} onDelete={onDeleteTask} />
      </div>

      {error && <div className="card error-card"><p>{error}</p></div>}
    </div>
  );
};

export default ScrapeForm;