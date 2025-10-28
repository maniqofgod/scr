import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { FaSearch, FaDownload, FaHistory, FaCog, FaSignOutAlt, FaFolder, FaBars, FaTimes, FaChartBar, FaYoutube } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import './Sidebar.css';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Close mobile menu when clicking outside or on navigation
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isMobileMenuOpen && !event.target.closest('.sidebar') && !event.target.closest('.mobile-menu-toggle')) {
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMobileMenuOpen]);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  const navItems = [
   { to: '/', text: 'Scraper', icon: <FaSearch />, exact: true },
   { to: '/analytics', text: 'Analytics', icon: <FaChartBar /> },
   { to: '/youtube', text: 'YouTube Upload', icon: <FaYoutube /> },
   { to: '/downloader', text: 'Downloader', icon: <FaDownload /> },
   { to: '/history', text: 'Riwayat', icon: <FaHistory /> },
    { to: '/files', text: 'File Manager', icon: <FaFolder /> },
    { to: '/admin', text: 'Admin', icon: <FaCog />, adminOnly: true },
  ];

  return (
    <>
      {/* Mobile Menu Toggle */}
      <button
        className={`mobile-menu-toggle ${isMobileMenuOpen ? 'open' : ''}`}
        onClick={toggleMobileMenu}
        aria-label="Toggle mobile menu"
      >
        {isMobileMenuOpen ? <FaTimes /> : <FaBars />}
      </button>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="mobile-menu-overlay" onClick={closeMobileMenu}></div>
      )}

      <aside className={`sidebar ${isMobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-content">
          <div className="sidebar-header">
            <h2>Scrapper</h2>
            {/* Close button for mobile */}
            <button
              className="mobile-close-btn"
              onClick={closeMobileMenu}
              aria-label="Close menu"
            >
              <FaTimes />
            </button>
          </div>

          <nav className="sidebar-nav">
            <ul>
              {navItems.map((item) => {
                if (item.adminOnly && user?.role !== 'admin') {
                  return null;
                }
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
                      end={item.exact}
                      onClick={closeMobileMenu}
                    >
                      {item.icon}
                      <span>{item.text}</span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        {user && (
          <div className="sidebar-footer">
            <div className="user-info">
              <span className="username">{user.username}</span>
              <span className="role">({user.role})</span>
            </div>
            <div className="sidebar-actions">
              <button onClick={logout} className="logout-button" title="Logout">
                <FaSignOutAlt />
              </button>
            </div>
          </div>
        )}
      </aside>
    </>
  );
};

export default Sidebar;