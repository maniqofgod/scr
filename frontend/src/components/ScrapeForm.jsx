import React, { useState, useEffect } from 'react';
import api from '../api/axiosConfig';
import TaskList from './TaskList';
import ApiKeyManager from './ApiKeyManager';
import DragDropInput from './DragDropInput';
import './ScrapeForm.css';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { format, parseISO } from 'date-fns';

const ScrapeForm = ({ onStart, loading, tasks, error, onCancelTask, onDeleteTask }) => {
  const [platform, setPlatform] = useState('');
  const [target, setTarget] = useState('');
  const [urls, setUrls] = useState([]); // Store multiple URLs
  const [currentInput, setCurrentInput] = useState(''); // Track current input in DragDropInput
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

  const handleUrlsAdded = (newUrls) => {
    // Filter out URLs that are already in the list
    const uniqueUrls = newUrls.filter(url => !urls.includes(url));
    if (uniqueUrls.length > 0) {
      setUrls(prevUrls => [...prevUrls, ...uniqueUrls]);
      setTarget(uniqueUrls[0]); // Set first URL as target for compatibility
      setCurrentInput(uniqueUrls.join('\n')); // Update current input
    }
  };

  const removeUrl = (urlToRemove) => {
    setUrls(prevUrls => prevUrls.filter(url => url !== urlToRemove));
    if (target === urlToRemove && urls.length > 1) {
      const remainingUrls = urls.filter(url => url !== urlToRemove);
      setTarget(remainingUrls[0]);
    } else if (target === urlToRemove) {
      setTarget('');
    }
  };

  const handleInputChange = (value) => {
    setCurrentInput(value);
    // Also update target if it's a single line or single keyword
    const lines = value.split('\n').map(line => line.trim()).filter(line => line.length > 0);
    if (lines.length === 1) {
      setTarget(lines[0]);
    } else if (lines.length > 1) {
      // For multiple keywords, join them back with newlines for display
      setTarget(lines.join('\n'));
    } else {
      setTarget('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log("Form submitted with:", { platform, target, urls, currentInput });

    const selectedActor = actors.find(actor => actor.platformId === platform);
    if (!selectedActor) {
        alert("Platform scraper tidak valid.");
        return;
    }

    const isUrl = (str) => /^(https?:\/\/|www\.)/i.test(str);
    let inputKey;
    let scrapeType;
    let targetToUse = target;

    // Use first URL from urls array if available
    if (urls.length > 0) {
      targetToUse = urls[0];
    }

    if (selectedActor.inputType === 'url') {
        if (!isUrl(targetToUse)) {
            alert(`Input untuk ${selectedActor.displayName} harus berupa URL.`);
            return;
        }
        inputKey = selectedActor.inputKeys?.url || selectedActor.inputKey || 'startUrls';
        scrapeType = 'url';
    } else if (selectedActor.inputType === 'keyword') {
        inputKey = selectedActor.inputKeys?.keyword || selectedActor.inputKey || 'keywords';
        scrapeType = 'keyword';
    } else if (selectedActor.inputType === 'string') {
        inputKey = selectedActor.inputKey || 'input';
        scrapeType = 'string';
    } else { // 'any'
        if (isUrl(targetToUse)) {
            inputKey = selectedActor.inputKeys?.url || selectedActor.inputKey || 'startUrls';
            scrapeType = 'url';
        } else {
            inputKey = selectedActor.inputKeys?.keyword || selectedActor.inputKey || 'keywords';
            scrapeType = 'keyword';
        }
    }

    // Check if we have any valid input
    if (!targetToUse.trim() && urls.length === 0 && !currentInput.trim()) {
        alert("Target tidak boleh kosong. Masukkan URL atau pilih platform terlebih dahulu.");
        return;
    }

    // If no URLs in array but we have currentInput, process based on input type
    if (urls.length === 0 && currentInput.trim()) {
        const extractedInputs = currentInput.split('\n').map(input => input.trim()).filter(input => input.length > 0);

        if (extractedInputs.length > 0) {
            if (selectedActor.inputType === 'keyword') {
                // For keyword platforms, split by newlines if present
                const keywords = currentInput.split('\n').map(k => k.trim()).filter(k => k.length > 0);
                if (keywords.length > 0) {
                    setUrls(keywords);
                    targetToUse = keywords[0]; // Use first keyword as target
                } else {
                    alert("Keyword tidak boleh kosong.");
                    return;
                }
            } else if (selectedActor.inputType === 'url') {
                // For URL platforms, validate URLs
                const validUrls = extractedInputs.filter(url => isUrl(url));
                if (validUrls.length > 0) {
                    setUrls(validUrls);
                    targetToUse = validUrls[0];
                } else {
                    alert(`Input untuk ${selectedActor.displayName} harus berupa URL yang valid.`);
                    return;
                }
            } else if (selectedActor.inputType === 'string') {
                // For string inputs, use the first line as the string value
                targetToUse = extractedInputs[0];
            } else { // 'any' type
                // Try to detect if input contains valid URLs
                const validUrls = extractedInputs.filter(url => isUrl(url));
                if (validUrls.length > 0) {
                    setUrls(validUrls);
                    targetToUse = validUrls[0];
                } else {
                    // If no valid URLs found, treat as keywords (split by newlines if present)
                    const keywords = currentInput.split('\n').map(k => k.trim()).filter(k => k.length > 0);
                    if (keywords.length > 0) {
                        setUrls(keywords);
                        targetToUse = keywords[0];
                    } else {
                        alert("Input tidak valid. Masukkan URL atau keyword.");
                        return;
                    }
                }
            }
        } else {
            alert("Target tidak boleh kosong.");
            return;
        }
    }

    // Validate target for URL type inputs only
    if (selectedActor.inputType === 'url' && !isUrl(targetToUse)) {
        alert(`Input untuk ${selectedActor.displayName} harus berupa URL yang valid.`);
        return;
    }

    // Additional validation for keyword inputs
    if (selectedActor.inputType === 'keyword' && (!targetToUse || targetToUse.trim() === '')) {
        alert(`Input untuk ${selectedActor.displayName} harus berupa keyword yang valid.`);
        return;
    }

    // Prepare input based on scrape type and actor configuration
    let inputValue;
    if (scrapeType === 'keyword') {
        // For keywords, split by newlines if present, otherwise use target directly
        if (urls.length > 0) {
            inputValue = urls;
        } else if (targetToUse.includes('\n')) {
            // Split multiline keyword input into array
            inputValue = targetToUse.split('\n').map(keyword => keyword.trim()).filter(keyword => keyword.length > 0);
        } else {
            inputValue = targetToUse;
        }
    } else if (scrapeType === 'string') {
        // For string inputs, use target directly as string
        inputValue = targetToUse;
    } else {
        // For URLs, use array format
        inputValue = urls.length > 0 ? urls : [targetToUse];
    }

    // Handle multiple keywords - create separate tasks for each keyword
    if (scrapeType === 'keyword' && Array.isArray(inputValue) && inputValue.length > 1) {
        console.log(`Multiple keywords detected: ${inputValue.length} keywords`);
        console.log(`Keywords: ${inputValue.join(', ')}`);

        // Create separate scraping tasks for each keyword
        const keywordTasks = inputValue.map(keyword => {
            const singleInput = {
                [inputKey]: keyword,
                ...additionalOptions,
            };

            return singleInput;
        });

        // Start all tasks
        const taskPromises = keywordTasks.map((taskInput, index) => {
            console.log(`Starting task ${index + 1}/${keywordTasks.length} for keyword: ${inputValue[index]}`);
            return onStart(selectedActor.actorId, taskInput, platformInfo);
        });

        try {
            const results = await Promise.allSettled(taskPromises);
            const successful = results.filter(r => r.status === 'fulfilled').length;
            const failed = results.filter(r => r.status === 'rejected').length;

            console.log(`Tasks completed: ${successful} successful, ${failed} failed`);

            if (successful > 0) {
                alert(`Berhasil memulai ${successful} tugas scraping. ${failed > 0 ? `${failed} tugas gagal.` : ''}`);
            } else {
                alert('Semua tugas scraping gagal. Silakan coba lagi.');
            }
        } catch (error) {
            console.error("Error starting multiple tasks:", error);
            alert("Terjadi kesalahan saat memulai scraping. Silakan coba lagi.");
        }

        return; // Exit early since we're handling multiple tasks
    }

    const input = {
      [inputKey]: inputValue,
      ...additionalOptions,
    };

    console.log("Mengirim input dari frontend:", JSON.stringify(input, null, 2));
    console.log("Platform info:", { platformId: selectedActor.platformId, displayName: selectedActor.displayName, scrapeType });

    const platformInfo = {
        platformId: selectedActor.platformId,
        displayName: selectedActor.displayName,
        scrapeType: scrapeType,
    };

    try {
      const result = onStart(selectedActor.actorId, input, platformInfo);
      console.log("onStart result:", result);
    } catch (error) {
      console.error("Error calling onStart:", error);
      alert("Terjadi kesalahan saat memulai scraping. Silakan coba lagi.");
    }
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
        default: opt.default
    }));

    if (optionsToRender.length === 0) {
        return null;
    }

    return (
      <>
        <h4 style={{ marginTop: '1.5rem', marginBottom: '1rem' }}>Opsi Tambahan</h4>
        <div className="options-grid">
          {optionsToRender.map(option => (
            <div className="input-row" key={option.key}>
              <label>{option.label}:</label>
              {option.type === 'select' ? (
                <select
                  value={additionalOptions[option.key] ?? ''}
                  onChange={e => handleOptionChange(option.key, e.target.value, option.type)}
                >
                  {option.key === 'sortVideosBy' && (
                    <>
                      <option value="">Pilih...</option>
                      <option value="NEWEST">Terbaru</option>
                      <option value="POPULAR">Populer</option>
                      <option value="OLDEST">Terlama</option>
                    </>
                  )}
                  {option.key === 'dateFilter' && (
                    <>
                      <option value="">Tidak Ada</option>
                      <option value="hour">Jam Terakhir</option>
                      <option value="today">Hari Ini</option>
                      <option value="week">Minggu Terakhir</option>
                      <option value="month">Bulan Terakhir</option>
                      <option value="year">Tahun Terakhir</option>
                    </>
                  )}
                  {option.key === 'sortingOrder' && (
                    <>
                      <option value="">Pilih...</option>
                      <option value="descending">Menurun</option>
                      <option value="ascending">Menaik</option>
                    </>
                  )}
                </select>
              ) : option.type === 'date' ? (
                <DatePicker
                  selected={additionalOptions[option.key] ? parseISO(additionalOptions[option.key]) : null}
                  onChange={(selectedDate) => handleOptionChange(option.key, selectedDate ? format(selectedDate, 'yyyy-MM-dd') : '', option.type)}
                  dateFormat="dd/MM/yyyy"
                  placeholderText="dd/mm/yyyy"
                  className="date-picker-input"
                />
              ) : (
                <input
                  type={option.type === 'number' ? 'number' : 'text'}
                  value={additionalOptions[option.key] ?? ''}
                  onChange={e => handleOptionChange(option.key, e.target.value, option.type)}
                />
              )}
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
          <div className="target-input-container">
            <DragDropInput
              onUrlsAdded={handleUrlsAdded}
              onInputChange={handleInputChange}
              placeholder={platform ? `Masukkan ${actors.find(a => a.platformId === platform)?.targetLabel?.toLowerCase() || 'URL'} untuk scraping...` : 'Pilih platform terlebih dahulu'}
            />

            {/* Display added URLs */}
            {urls.length > 0 && (
              <div className="added-urls">
                <h5>URLs yang akan diproses ({urls.length}):</h5>
                <div className="url-list">
                  {urls.map((url, index) => (
                    <div key={index} className="url-item">
                      <span className="url-text">{url}</span>
                      <button
                        type="button"
                        onClick={() => removeUrl(url)}
                        className="remove-url-btn"
                        title="Hapus URL"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        
        {renderAdditionalOptions()}

        <div className="form-actions">
            <button type="submit" disabled={loading || !platform} className="button-base button-primary">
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