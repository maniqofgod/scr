import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import LoginPage from './pages/LoginPage';
import YouTubeUploadPage from './pages/YouTubeUploadPage';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsOfService from './pages/TermsOfService';
import DataDeletion from './pages/DataDeletion';
import DashboardPage from './pages/DashboardPage';
import AdminPage from './pages/AdminPage';
import DownloaderPage from './pages/DownloaderPage';
import HistoryPage from './pages/HistoryPage';
import FileManagerPage from './pages/FileManagerPage';
import AnalyticsPage from './pages/AnalyticsPage';
import PrivateRoute from './components/PrivateRoute';
import Layout from './components/Layout';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Routes>
          {/* Rute Publik (tanpa layout) */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/terms-of-service" element={<TermsOfService />} />
          <Route path="/data-deletion" element={<DataDeletion />} />

          {/* Rute Terproteksi (dengan layout) */}
          <Route
            path="/"
            element={<PrivateRoute><Layout /></PrivateRoute>}
          >
            <Route index element={<DashboardPage />} />
            <Route path="youtube" element={<YouTubeUploadPage />} />
            <Route path="downloader" element={<DownloaderPage />} />
            <Route path="history" element={<HistoryPage />} />
            <Route path="files" element={<FileManagerPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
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
    </ThemeProvider>
  );
}

export default App;