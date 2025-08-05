import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import AdminPage from './pages/AdminPage';
import DownloaderPage from './pages/DownloaderPage';
import HistoryPage from './pages/HistoryPage';
import PrivateRoute from './components/PrivateRoute';
import Layout from './components/Layout';

function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Rute Publik (tanpa layout) */}
        <Route path="/login" element={<LoginPage />} />

        {/* Rute Terproteksi (dengan layout) */}
        <Route 
          path="/" 
          element={<PrivateRoute><Layout /></PrivateRoute>}
        >
          <Route index element={<DashboardPage />} />
          <Route path="downloader" element={<DownloaderPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route 
            path="admin" 
            element={
              <PrivateRoute roles={['admin']}>
                <AdminPage />
              </PrivateRoute>
            } 
          />
        </Route>

        {/* Rute fallback */}
        <Route path="*" element={<div>Halaman Tidak Ditemukan</div>} />
      </Routes>
    </AuthProvider>
  );
}

export default App;