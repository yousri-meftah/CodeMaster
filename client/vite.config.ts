import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': '/src',
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: false,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
      '/agent': {
        target: process.env.VITE_AGENT_PROXY_TARGET ?? 'http://localhost:8100',
        ws: true,
        rewrite: (path) => path.replace(/^\/agent/, ''),
      },
    },
  },
}); 
