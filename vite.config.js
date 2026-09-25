import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        terrain: 'terrain.html',
        assetGallery: 'asset-gallery.html',
      },
    },
  },
  server: {
    port: 5173,
    open: '/terrain.html',
  },
});
