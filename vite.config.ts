import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' lets the built app load from file:// and from mobile WebViews.
// On Vercel (process.env.VERCEL is set during its builds) serve from the site root instead.
export default defineConfig({
  base: process.env.VERCEL ? '/' : './',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true, // allow the sandbox preview host
  },
  build: { outDir: 'dist' },
});
