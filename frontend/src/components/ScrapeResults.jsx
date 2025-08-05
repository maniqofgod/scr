import React, { useState, useMemo } from 'react';
import './ScrapeResults.css';

const ScrapeResults = ({ tasks, onClear }) => {
  const [openPlatform, setOpenPlatform] = useState(null);

  const completedTasks = useMemo(() => {
    return Object.values(tasks).filter(task => task.state === 'completed' && task.result);
  }, [tasks]);

  const groupedByPlatform = useMemo(() => {
    const groups = {};
    completedTasks.forEach(task => {
      const platformName = task.data?.platformInfo?.displayName || 'Lainnya';
      if (!groups[platformName]) {
        groups[platformName] = [];
      }
      groups[platformName].push(task);
    });
    return groups;
  }, [completedTasks]);

  const togglePlatform = (platformName) => {
    setOpenPlatform(openPlatform === platformName ? null : platformName);
  };

  if (completedTasks.length === 0) {
    return null;
  }

  return (
    <div className="scrape-results-container card">
      <div className="results-header">
        <button onClick={onClear} className="button-base button-danger">
          Bersihkan Semua Hasil
        </button>
      </div>
      {Object.entries(groupedByPlatform).map(([platformName, tasks]) => (
        <div key={platformName} className="platform-group">
          <button className="platform-header" onClick={() => togglePlatform(platformName)}>
            <span>{platformName} ({tasks.length} hasil)</span>
            <span className={`arrow ${openPlatform === platformName ? 'up' : 'down'}`}></span>
          </button>
          {openPlatform === platformName && (
            <ul className="results-list">
              {tasks.map(task => (
                <li key={task.id} className="result-item">
                  <a href={`/api/data/download/${task.result.fileName}`} download>
                    {task.result.fileName}
                  </a>
                  <span>({new Date(task.result.timestamp).toLocaleString()})</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
};

export default ScrapeResults;