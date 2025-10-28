import React, { useState, useRef } from 'react';
import './DragDropInput.css';

const DragDropInput = ({ onUrlsAdded, onInputChange, placeholder = "Masukkan URL atau drag & drop file teks..." }) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const textareaRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    setIsDragOver(false);

    const files = Array.from(e.dataTransfer.files);
    const textFiles = files.filter(file => file.type === 'text/plain' || file.name.endsWith('.txt'));

    if (textFiles.length > 0) {
      // Process text files
      for (const file of textFiles) {
        try {
          const text = await file.text();
          const urls = extractUrlsFromText(text);
          if (urls.length > 0) {
            onUrlsAdded(urls);
          }
        } catch (error) {
          console.error('Error reading file:', error);
        }
      }
    } else if (e.dataTransfer.getData('text/plain')) {
      // Handle dragged text/URLs
      const draggedText = e.dataTransfer.getData('text/plain');
      const urls = extractUrlsFromText(draggedText);
      if (urls.length > 0) {
        onUrlsAdded(urls);
      }
    }
  };

  const extractUrlsFromText = (text) => {
    // Simple URL extraction regex
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const matches = text.match(urlRegex);
    return matches || [];
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    setInputValue(value);

    // Call the callback to update parent component
    if (onInputChange) {
      onInputChange(value);
    }

    // Auto-extract URLs as user types
    const urls = extractUrlsFromText(value);
    if (urls.length > 0) {
      // You can optionally process URLs here or wait for submit
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const urls = extractUrlsFromText(inputValue);
      if (urls.length > 0) {
        onUrlsAdded(urls);
        setInputValue(''); // Clear input after processing
      }
    }
  };

  const handlePaste = (e) => {
    // Allow normal paste behavior, but also extract URLs
    setTimeout(() => {
      const urls = extractUrlsFromText(inputValue);
      if (urls.length > 0) {
        // Optional: Auto-process on paste
      }
    }, 0);
  };

  return (
    <div className="drag-drop-input">
      <div
        className={`input-container ${isDragOver ? 'drag-over' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <textarea
          ref={textareaRef}
          value={inputValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          placeholder={placeholder}
          className="url-input"
          rows={4}
        />

        <div className="input-actions">
          <div className="drag-indicator">
            <span className="drag-icon">📎</span>
            <span className="drag-text">
              {isDragOver ? 'Lepaskan untuk menambahkan URL' : 'Drag & drop file .txt di sini'}
            </span>
          </div>

          <div className="input-hints">
            <span className="hint">• Tekan Enter untuk memproses URL</span>
            <span className="hint">• Paste multiple URL sekaligus</span>
            <span className="hint">• Drag file teks dari desktop</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DragDropInput;