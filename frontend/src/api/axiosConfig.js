import axios from 'axios';

// Membuat instance Axios
const api = axios.create({
  // baseURL akan menggunakan proxy configuration dari vite.config.js
  // atau fallback ke localhost for development
  baseURL: '/api', // Use relative path to leverage Vite proxy
  headers: {
    'Content-Type': 'application/json',
  },
  // withCredentials: true, // Removed for same-origin requests
});

/**
 * Interceptor untuk menambahkan token otentikasi ke setiap permintaan.
 */
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token'); // Mengambil token dari localStorage
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);



export default api;
