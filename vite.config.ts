import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    /* public/assets keeps fixed names; files built by Vite have a hash and are cached for good (vercel.json). */
    assetsDir: 'static',
    copyPublicDir: !isSsrBuild,
  },
}));
