import { defineConfig } from 'vite';

// base: './' keeps asset URLs relative, so the built game can be hosted
// from any sub-path (GitHub Pages, itch.io, etc.).
export default defineConfig({
  base: './',
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
  build: {
    target: 'es2022',
    sourcemap: true,
    chunkSizeWarningLimit: 1600,
  },
});
