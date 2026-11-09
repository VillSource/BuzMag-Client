import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// BuzMag — Vite bundler config.
// The alias below is mirrored in tsconfig.json ("paths") so every layer can import via "@/...".
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    host: '127.0.0.1',
    watch: {
      // Browser profiles and screenshot artifacts write constantly; watching them
      // would trigger endless HMR full reloads during local verification.
      ignored: ['**/.chrome-*/**', '**/.chrome-cdp/**', '**/shots/**', '**/.npm-cache/**', '**/dist/**'],
    },
  },
  build: {
    target: 'es2022',
    sourcemap: true,
    chunkSizeWarningLimit: 900,
  },
});
