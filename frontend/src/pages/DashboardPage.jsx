import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ScrapeForm from '../components/ScrapeForm';
import { useScrapeTask } from '../hooks/useScrapeTask.jsx';
import './DashboardPage.css';

const DashboardPage = () => {
  const {
    tasks,
    loading,
    error,
    startTask,
    cancelTask,
    lastCompletedTask,
    clearLastCompletedTask,
    deleteTask,
  } = useScrapeTask();

  const navigate = useNavigate();

  useEffect(() => {
    if (lastCompletedTask) {
      clearLastCompletedTask();
    }
  }, [lastCompletedTask, clearLastCompletedTask]);

  return (
    <div className="dashboard-page">
      {/* Scrape Form Section */}
      <div className="scrape-section">
        <ScrapeForm
          onStart={startTask}
          loading={loading}
          tasks={tasks}
          error={error}
          onCancelTask={cancelTask}
          onDeleteTask={deleteTask}
          lastCompletedTask={lastCompletedTask}
        />
      </div>
    </div>
  );
};

export default DashboardPage;