import React, { useState } from 'react';
import UserManagement from '../components/UserManagement';
import ApifyConfigManager from '../components/ApifyConfigManager';
import CookieManager from '../components/CookieManager';
import ApiKeyManager from '../components/ApiKeyManager';
import ClientSecretPanel from '../components/ClientSecretPanel';
import YouTubeAccountManager from '../components/YouTubeAccountManager';

import './AdminPage.css';

const AdminPage = () => {
  const [activeTab, setActiveTab] = useState('users');

  const renderContent = () => {
    switch (activeTab) {
      case 'users':
        return <UserManagement />;
      case 'apify-config':
        return <ApifyConfigManager />;
      case 'cookies':
        return <CookieManager />;
      case 'facebook':
        return <div>Facebook Config - Coming Soon</div>;
      case 'cs':
        return <ClientSecretPanel />;
      case 'youtube-accounts':
        return <YouTubeAccountManager />;
      case 'api-keys':
        return <ApiKeyManager />;
      default:
        return <UserManagement />;
    }
  };

  return (
    <div className="admin-page">
      <header>
        <h1>Panel Admin</h1>
        <p>Kelola konfigurasi sistem, pengguna, dan kunci API.</p>
      </header>

      <div className="admin-tabs">
        <button className={`tab-button ${activeTab === 'users' ? 'active' : ''}`} onClick={() => setActiveTab('users')}>
          Manajemen Pengguna
        </button>
        <button className={`tab-button ${activeTab === 'apify-config' ? 'active' : ''}`} onClick={() => setActiveTab('apify-config')}>
          Konfigurasi Aktor
        </button>
        <button className={`tab-button ${activeTab === 'facebook' ? 'active' : ''}`} onClick={() => setActiveTab('facebook')}>
          Konfigurasi Facebook
        </button>
        <button className={`tab-button ${activeTab === 'youtube-accounts' ? 'active' : ''}`} onClick={() => setActiveTab('youtube-accounts')}>
          YouTube Accounts
        </button>
        <button className={`tab-button ${activeTab === 'cs' ? 'active' : ''}`} onClick={() => setActiveTab('cs')}>
          Client Secrets
        </button>
        <button className={`tab-button ${activeTab === 'api-keys' ? 'active' : ''}`} onClick={() => setActiveTab('api-keys')}>
          Manajemen Kunci API
        </button>
        <button className={`tab-button ${activeTab === 'cookies' ? 'active' : ''}`} onClick={() => setActiveTab('cookies')}>
          Manajemen Cookie
        </button>
      </div>

      <div className="admin-content">
        {renderContent()}
      </div>
    </div>
  );
};

export default AdminPage;