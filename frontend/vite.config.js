import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  base: './', // Add this line for Electron compatibility
  server: {
    port: 3066,
    strictPort: true,
    allowedHosts: [
      'scraper.1337.edu.pl',
      'sclerotomic-tristan-variationally.ngrok-free.dev',
      'bots.1337.edu.pl'
    ],
    hmr: false,
    // HTTP only for Cloudflare Tunnel compatibility

    proxy: {
      '/api': {
        target: 'http://localhost:3055', // Backend on localhost for development
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
