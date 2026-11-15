import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Two production targets:
//   npm run build        GitHub Pages project site, served from /sgf2026-showcase-explorer/
//   npm run build:site   holistic.games, served from /sgf-2026/ (copied into the site repo's public/)
// Dev always runs at '/'.
const TARGETS = {
  pages: { base: '/sgf2026-showcase-explorer/', url: 'https://eddiewing.github.io/sgf2026-showcase-explorer/', outDir: 'dist' },
  site: { base: '/sgf-2026/', url: 'https://holistic.games/sgf-2026/', outDir: 'dist-site' },
};

/** Point canonical / Open Graph URLs at the target's public address. */
function absoluteUrls(url: string): Plugin {
  return {
    name: 'absolute-urls',
    transformIndexHtml: (html) => html.split('__SITE_URL__').join(url),
  };
}

export default defineConfig(({ command, mode }) => {
  const t = mode === 'site' ? TARGETS.site : TARGETS.pages;
  return {
    base: command === 'build' ? t.base : '/',
    plugins: [react(), absoluteUrls(t.url)],
    build: {
      outDir: t.outDir,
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
  };
});
