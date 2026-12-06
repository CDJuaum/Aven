import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// fs.allow lets the chrome reuse the prototype's design tokens and font (one source of truth).
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { rollupOptions: { input: { index: 'index.html', newtab: 'newtab.html', history: 'history.html' } } },
  server: { fs: { allow: ['../..'] } },
});
