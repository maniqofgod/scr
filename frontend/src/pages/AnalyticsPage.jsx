import React from 'react';
import { Link } from 'react-router-dom';
import AnalyticsDashboard from '../components/AnalyticsDashboard';

const AnalyticsPage = () => {
  return (
    <div className="analytics-page">
      <div className="analytics-content">
        <AnalyticsDashboard />
        <div style={linksStyle}>
          <Link to="/privacy-policy" style={linkStyle}>
            Kebijakan Privasi
          </Link>
          <span style={separatorStyle}>|</span>
          <Link to="/terms-of-service" style={linkStyle}>
            Syarat & Ketentuan
          </Link>
          <span style={separatorStyle}>|</span>
          <Link to="/data-deletion" style={linkStyle}>
            Hapus Data
          </Link>
        </div>
      </div>
    </div>
  );
};

// Gaya CSS-in-JS
const linksStyle = {
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  gap: '1rem',
  flexWrap: 'wrap',
  marginTop: '2rem', // Added margin to separate from dashboard
};

const linkStyle = {
  color: '#646cff',
  textDecoration: 'none',
  transition: 'color 0.3s ease',
  fontSize: '0.9rem',
};

const separatorStyle = {
  color: '#555',
  fontSize: '0.9rem',
};

export default AnalyticsPage;
