import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves project sites from /<repo>/. Use that base for production
// builds; keep '/' for local dev so the dev server stays at the root.
const REPO_BASE = '/sgf2026-showcase-explorer/';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? REPO_BASE : '/',
  plugins: [react()],
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks: {
          charts: ['recharts'],
          table: ['@tanstack/react-table', '@tanstack/react-virtual'],
          vendor: ['react', 'react-dom', 'react-router-dom'],
        },
      },
    },
  },
}));
