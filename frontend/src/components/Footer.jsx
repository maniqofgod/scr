import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer style={footerStyle}>
      <div style={containerStyle}>
        <div style={linksContainerStyle}>
        </div>
      </div>
    </footer>
  );
};

// Gaya CSS-in-JS
const footerStyle = {
  backgroundColor: '#1a1a1a',
  borderTop: '1px solid #333',
  padding: '1rem 0',
  marginTop: 'auto',
  color: '#888',
  fontSize: '0.9rem',
};

const containerStyle = {
  maxWidth: '1200px',
  margin: '0 auto',
  padding: '0 1rem',
  textAlign: 'center',
};

const linksContainerStyle = {
  marginBottom: '1rem',
};

const linksStyle = {
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  gap: '1rem',
  flexWrap: 'wrap',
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

const copyrightContainerStyle = {
  textAlign: 'center',
  paddingTop: '0.5rem',
};

const copyrightStyle = {
  color: '#666',
  fontSize: '0.85rem',
  margin: 0,
};

export default Footer;
