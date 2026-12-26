// vite.config.js
// Vite is the fast development server for the frontend.
// The proxy forwards any request starting with /api to our Express backend on port 4000,
// so the browser never needs to know the backend's address.

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Lets the temporary public link (trycloudflare.com) reach the dev server
    allowedHosts: ['.trycloudflare.com', 'localhost'],
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
});
