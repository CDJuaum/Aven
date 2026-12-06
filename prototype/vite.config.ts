import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// fs.allow '..' lets the prototype import the shared logo SVGs from ../brand.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 5173, fs: { allow: ['..'] } },
});
