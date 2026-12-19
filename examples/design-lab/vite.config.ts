import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import optimizeLocales from '@react-aria/optimize-locales-plugin';

// base './': the build runs from any directory (a static host, a phone test under a sub-path).
export default defineConfig({
  base: './',
  // React Aria's built-in texts (calendar, date segments, list box) only in the app's languages
  plugins: [react(), { ...optimizeLocales.vite({ locales: ['de-CH', 'de-DE'] }), enforce: 'pre' }],
  // cssTarget: keep light-dark(), @layer and nesting as written. Without it the bundler lowers
  // light-dark() to a variable trick that follows only the page's color-scheme, so a dark
  // preview inside a light page (the kit) turns light. Safari 17.5 is the oldest target.
  build: { outDir: 'dist', emptyOutDir: true, cssTarget: ['safari17.5', 'chrome123', 'firefox120'] },
  server: { host: '127.0.0.1' },
});
