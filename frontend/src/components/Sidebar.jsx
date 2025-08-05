import React from 'react';
import { NavLink } from 'react-router-dom';
import { FaSearch, FaDownload, FaHistory, FaCog, FaSignOutAlt } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import './Sidebar.css';

const Sidebar = () => {
  const { user, logout } = useAuth();

  const navItems = [
    { to: '/', text: 'Scraper', icon: <FaSearch />, exact: true },
    { to: '/downloader', text: 'Downloader', icon: <FaDownload /> },
    { to: '/history', text: 'Riwayat', icon: <FaHistory /> },
    { to: '/admin', text: 'Admin', icon: <FaCog />, adminOnly: true },
  ];

  return (
    <aside className="sidebar">
      <div>
        <div className="sidebar-header">
          <h2>Scrapper</h2>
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
          <button onClick={logout} className="logout-button">
            <FaSignOutAlt />
          </button>
        </div>
      )}
    </aside>
  );
};

export default Sidebar;