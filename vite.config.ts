import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig({
  base: process.env.GITHUB_PAGES === 'true' ? '/e-bike-3d-studio/' : '/',
  assetsInclude: ['**/*.wasm'],
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, '.'),
    },
  },
  build: {
    target: 'esnext',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'three';
          if (
            id.includes('/src/data/partLibrary') ||
            id.includes('/src/logic/partCompatibility') ||
            id.includes('/src/three/partPreviewFactory')
          ) {
            return 'part-library';
          }
          return undefined;
        },
      },
    },
  },
});
