import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

// The site is served from GitHub Pages under /app-foundation/ (SITE_BASE overrides it, e.g. '/'
// for a local preview). cssTarget keeps light-dark(), @layer and nesting as written, like every
// app on the design module (docs/design-language.md, "Build target").
export default defineConfig({
  base: process.env.SITE_BASE ?? '/app-foundation/',
  plugins: [react()],
  resolve: {
    alias: { '@ds': fileURLToPath(new URL('./src/foundation', import.meta.url)) },
    dedupe: ['react', 'react-dom'],
  },
  build: { outDir: 'dist', emptyOutDir: true, cssTarget: ['safari17.5', 'chrome123', 'firefox120'], target: ['safari17.5', 'chrome123', 'firefox120'], chunkSizeWarningLimit: 900 },
  ssr: { noExternal: true },
  server: { host: '127.0.0.1', port: 5280 },
});
