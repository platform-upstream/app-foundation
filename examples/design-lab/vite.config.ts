import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './': the build runs from any directory (a static host, a phone test under a sub-path).
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist', emptyOutDir: true },
  server: { host: '127.0.0.1' },
});
