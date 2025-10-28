import React, { useState, useEffect, useCallback } from 'react';
import api from '../api/axiosConfig';

export const useScrapeTask = () => {
  const [tasks, setTasks] = useState({});
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [lastCompletedTask, setLastCompletedTask] = useState(null);
  const [latestJsonContent, setLatestJsonContent] = useState(null); // State baru untuk konten JSON

  useEffect(() => {
    const fetchActiveTasks = async () => {
      try {
        const response = await api.get('/scrape/active-tasks');
        const activeTasks = response.data.reduce((acc, task) => {
          acc[task.id] = task;
          return acc;
        }, {});
        setTasks(prev => ({ ...activeTasks, ...prev }));
      } catch (err) {
        console.error("Gagal memuat tugas aktif:", err);
      }
    };
    fetchActiveTasks();
  }, []); // Hanya berjalan sekali saat komponen dimuat
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const response = await api.get('/scrape/history');
        const historyTasks = response.data.reduce((acc, task) => {
          acc[task.jobId] = {
            id: task.jobId,
            state: task.status,
            result: {
              fileName: task.resultFileName,
              timestamp: task.completedAt,
            },
            data: {
              platformInfo: { displayName: task.platform },
              input: { startUrls: [task.target] }
            },
            isFromHistory: true,
          };
          return acc;
        }, {});
        setTasks(prev => ({ ...historyTasks, ...prev }));
      } catch (err) {
        console.error("Gagal memuat riwayat scrape:", err);
      }
    };
    fetchHistory();
  }, []);

  const startTask = async (actorId, input, platformInfo) => {
    setLoading(true);
    setError(null);
    setLatestJsonContent(null); // Bersihkan konten JSON lama saat memulai tugas baru
    try {
      const response = await api.post('/scrape/start', { actorId, input, platformInfo });
      const { taskId } = response.data;
      setTasks(prev => ({
        ...prev,
        [taskId]: { 
          id: taskId, 
          state: 'waiting', 
          progress: 0, 
          logs: [], 
          data: { actorId, input, platformInfo }
        }
      }));
      return taskId;
    } catch (err) {
      let errorMessage = 'Gagal memulai tugas.';
      if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      } else if (err.message.includes('ApifyApiError')) {
        errorMessage = `Gagal memulai Aktor Apify: ${err.message}`;
      }
      setError(errorMessage);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const cancelTask = async (taskId) => {
    try {
        await api.post(`/scrape/cancel/${taskId}`);
        setTasks(prev => {
            const newTasks = { ...prev };
            delete newTasks[taskId];
            return newTasks;
        });
    } catch (err) {
        setError(err.response?.data?.message || 'Gagal membatalkan tugas.');
    }
  };

  const fetchJsonContent = async (fileName) => {
    try {
      const response = await api.get(`/scrape/content/${fileName}`);
      setLatestJsonContent(response.data);
    } catch (err) {
      console.error(`Gagal memuat konten file ${fileName}:`, err);
      setLatestJsonContent({ error: `Gagal memuat file: ${err.message}` });
    }
  };

  const pollStatus = useCallback(async (taskId) => {
    try {
      const response = await api.get(`/scrape/status/${taskId}`);
      const { state, progress, logs, result } = response.data;
      
      setTasks(prev => ({
        ...prev,
        [taskId]: { ...prev[taskId], state, progress, logs, result }
      }));

      if (state === 'completed' && result?.fileName) {
        setLastCompletedTask({ taskId, result });
        fetchJsonContent(result.fileName); // Ambil konten JSON saat selesai
        return; 
      }

      if (['failed', 'cancelled'].includes(state)) {
        return;
      }

      setTimeout(() => pollStatus(taskId), 5000);
    } catch (err) {
      console.error(`Gagal mengambil status untuk tugas ${taskId}:`, err);
    }
  }, []);

  useEffect(() => {
    const activeTasks = Object.values(tasks).filter(t => ['active', 'waiting'].includes(t.state) && !t.isFromHistory);
    activeTasks.forEach(task => {
        if (!task.isPolling) {
            setTasks(prev => ({ ...prev, [task.id]: { ...task, isPolling: true } }));
            pollStatus(task.id);
        }
    });
  }, [tasks, pollStatus]);

  const clearLastCompletedTask = () => {
    setLastCompletedTask(null);
  };

  const deleteTask = async (taskId) => {
    const taskToDelete = tasks[taskId];
    
    // Selalu hapus dari state UI untuk responsivitas instan
    setTasks(prev => {
      const newTasks = { ...prev };
      delete newTasks[taskId];
      return newTasks;
    });

    // Jika tugas sudah selesai, coba hapus dari backend.
    if (taskToDelete && ['completed', 'failed', 'cancelled'].includes(taskToDelete.state)) {
      try {
        await api.delete(`/scrape/history/${taskToDelete.id}`);
      } catch (err) {
        // Jika error bukan 404, tampilkan pesan. 404 berarti data memang tidak ada di DB.
        if (err.response && err.response.status !== 404) {
          console.error(`Gagal menghapus tugas ${taskId} dari server:`, err);
          setError(err.response?.data?.message || 'Gagal menghapus riwayat tugas dari server.');
        } else {
          console.log(`Tugas ${taskId} tidak ada di riwayat server, hanya dihapus dari UI.`);
        }
      }
    }
  };

  return { 
    tasks, 
    loading, 
    error, 
    startTask, 
    cancelTask, 
    lastCompletedTask, 
    clearLastCompletedTask,
    latestJsonContent, // Ekspor state baru
    deleteTask,
  };
};