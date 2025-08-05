import axios from 'axios';

// Membuat instance Axios
const api = axios.create({
  // baseURL akan secara otomatis menggunakan proxy yang didefinisikan di vite.config.js
  // selama pengembangan. Untuk produksi, ini akan menjadi path relatif.
  baseURL: '/api', 
  headers: {
    'Content-Type': 'application/json',
  },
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


/**
 * Interceptor untuk menangani error.
 * Contoh: jika token tidak valid (401 Unauthorized), kita bisa Arahkan ke halaman login.
 */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Token mungkin kedaluwarsa atau tidak valid
      // AuthContext akan menangani logout
      console.error("Unauthorized access - mungkin token kedaluwarsa.");
      // Hapus token yang tidak valid untuk mencegah loop
      localStorage.removeItem('token');
      // Redirect ke halaman login
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;