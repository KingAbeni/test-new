import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/auth': 'http://localhost:5000',
      '/admin': 'http://localhost:5000',
      '/courses': 'http://localhost:5000',
      '/messages': 'http://localhost:5000',
      '/availability': 'http://localhost:5000',
      '/api': 'http://localhost:5000',
      '/uploads': 'http://localhost:5000',
    },
  },
})