import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Footer from './Footer';
import NotificationList from './NotificationList'; // Import NotificationList
import './Layout.css';

const Layout = () => {
  const location = useLocation();

  // Hanya tampilkan footer di halaman scraper saja
  const showFooter = location.pathname === '/downloader' ||
                     location.pathname.startsWith('/downloader');

  const [showNotifications, setShowNotifications] = useState(false); // State untuk menampilkan/menyembunyikan notifikasi
 
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="main-header">
          <button className="notification-toggle-button" onClick={() => setShowNotifications(!showNotifications)}>
            🔔 Notifikasi
          </button>
        </div>
        {showNotifications && <NotificationList />} {/* Tampilkan NotificationList jika showNotifications true */}
        <Outlet />
      </main>
      {showFooter && <Footer />}
    </div>
  );
};

export default Layout;