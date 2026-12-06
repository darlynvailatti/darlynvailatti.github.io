import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/',
  build: {
    outDir: 'build',
    // three.js is loaded lazily in its own chunk (~130 kB gzipped); it never blocks first paint.
    chunkSizeWarningLimit: 600,
  },
});
