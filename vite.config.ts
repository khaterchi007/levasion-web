import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// En dev, /api et /socket.io sont redirigés vers l'API locale (levasion-api sur :3000).
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
