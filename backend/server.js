import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:5000',
      '/auth': 'http://localhost:5000',
      '/Auth': 'http://localhost:5000', // Add this line
      '/courses': 'http://localhost:5000',
      '/admin': 'http://localhost:5000',
      '/messages': 'http://localhost:5000',
      '/availability': 'http://localhost:5000',
      '/uploads': 'http://localhost:5000'
    }
  }
})