import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// En dev, /api est redirigé vers l'API locale (levasion-api).
//  - API_PROXY_TARGET : adresse de l'API (défaut localhost:3000 ; "http://api:3000" dans docker-compose.dev.yml)
//  - VITE_USE_POLLING=1 : surveillance des fichiers par polling (dossiers montés dans Docker)
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    watch: process.env.VITE_USE_POLLING === '1' ? { usePolling: true, interval: 300 } : undefined,
    proxy: {
      '/api': process.env.API_PROXY_TARGET ?? 'http://localhost:3000',
    },
  },
});
