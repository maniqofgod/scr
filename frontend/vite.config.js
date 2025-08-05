import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5033, // Port untuk server pengembangan frontend
    strictPort: true, // Gagal jika port sudah digunakan, jangan coba port lain
    proxy: {
      // Proxy permintaan yang dimulai dengan /api ke server backend
      '/api': {
        target: 'http://localhost:3033', // Mengubah target ke localhost
        changeOrigin: true, // Diperlukan untuk virtual host
        secure: false,
      },
    },
  },
});