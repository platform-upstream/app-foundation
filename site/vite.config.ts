import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import optimizeLocales from '@react-aria/optimize-locales-plugin';
import { fileURLToPath } from 'node:url';

// The site is served from GitHub Pages under /app-foundation/ (SITE_BASE overrides it, e.g. '/'
// for a local preview). cssTarget keeps light-dark(), @layer and nesting as written, like every
// app on the design module (docs/design-language.md, "Build target").
// Web fonts without a late swap: a face that is not there at the first paint (about 100 ms; the
// prerender preloads Inter) waits for the next page instead of moving the text (layout shift).
const fontDisplayOptional: Plugin = {
  name: 'font-display-optional',
  enforce: 'pre',
  transform(code, id) {
    if (!id.includes('@fontsource') || !id.endsWith('.css')) return null;
    return { code: code.replaceAll('font-display: swap', 'font-display: optional'), map: null };
  },
};

export default defineConfig({
  base: process.env.SITE_BASE ?? '/app-foundation/',
  // React Aria's strings for German only (the design module's DesignForm controls)
  plugins: [fontDisplayOptional, react(), { ...optimizeLocales.vite({ locales: ['de-CH', 'de-DE'] }), enforce: 'pre' }],
  resolve: {
    alias: { '@ds': fileURLToPath(new URL('./src/foundation', import.meta.url)) },
    dedupe: ['react', 'react-dom'],
  },
  build: { outDir: 'dist', emptyOutDir: true, cssTarget: ['safari17.5', 'chrome123', 'firefox128'], target: ['safari17.5', 'chrome123', 'firefox128'], chunkSizeWarningLimit: 900 },
  ssr: { noExternal: true },
  server: { host: '127.0.0.1', port: 5280 },
});
