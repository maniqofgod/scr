import React, { createContext, useState, useEffect, useContext } from 'react';
import { jwtDecode } from 'jwt-decode';
import api from '../api/axiosConfig';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      try {
        const decoded = jwtDecode(token);
        // Periksa apakah token sudah kedaluwarsa
        if (decoded.exp * 1000 > Date.now()) {
          setUser({ username: decoded.username, role: decoded.role, id: decoded.sub });
          api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        } else {
          // Token kedaluwarsa, hapus dari state dan localStorage
          logout();
        }
      } catch (error) {
        console.error("Gagal mendekode token:", error);
        logout();
      }
    }
    setLoading(false);
  }, [token]);

  useEffect(() => {
    const interceptor = api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response && error.response.status === 401) {
          // Periksa apakah error 401 berasal dari endpoint YouTube playlists
          const isYouTubePlaylistError = error.config.url.includes('/youtube/playlists/');

          if (isYouTubePlaylistError) {
            // Jangan picu logout global untuk error playlist YouTube, biarkan ditangani secara lokal
            console.warn("YouTube playlist access unauthorized, handling locally.");
          } else {
            // Token aplikasi mungkin kedaluwarsa atau tidak valid, picu logout global
            console.error("Unauthorized access - mungkin token kedaluwarsa.");
            logout();
          }
        }
        return Promise.reject(error);
      }
    );

    return () => {
      api.interceptors.response.eject(interceptor);
    };
  }, []);

  const login = async (username, password) => {
    try {
      const response = await api.post('/auth/login', { username, password });
      const { token: newToken, user: userData } = response.data;
      
      localStorage.setItem('token', newToken);
      setToken(newToken);
      setUser(userData);
      api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;

      // Send token to extension if available
      if (window.chrome && chrome.runtime && chrome.runtime.id) {
        chrome.runtime.sendMessage({ type: 'SET_WEB_APP_TOKEN', data: newToken })
          .catch(error => console.warn('Could not send token to extension:', error));

        // Trigger cookie sync after login
        setTimeout(() => {
          chrome.runtime.sendMessage({ type: 'SYNC_TO_WEBAPP' })
            .catch(error => console.warn('Could not sync cookies after login:', error));
        }, 1000);
      }
      return true;
    } catch (error) {
      console.error('Login gagal:', error.response?.data?.message || error.message);
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    delete api.defaults.headers.common['Authorization'];

    // Clear token in extension if available
    if (window.chrome && chrome.runtime && chrome.runtime.id) {
      chrome.runtime.sendMessage({ type: 'SET_WEB_APP_TOKEN', data: null })
        .catch(error => console.warn('Could not clear token in extension:', error));
    }
  };

  const value = {
    user,
    token,
    login,
    logout,
    isAuthenticated: !!user,
    loading,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
