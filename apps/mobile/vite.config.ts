import { nxViteTsPaths } from '@nx/vite/plugins/nx-tsconfig-paths.plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  root: __dirname,
  cacheDir: '../../node_modules/.vite/apps/mobile',
  server: {
    port: 4201,
    // Reachable from a real phone on the same network.
    host: true,
    fs: { allow: ['../..'] },
    proxy: {
      '/socket.io': { target: 'ws://127.0.0.1:3000', ws: true },
    },
  },
  preview: {
    port: 4301,
    host: 'localhost',
  },
  plugins: [react(), nxViteTsPaths()],
  build: {
    outDir: '../../dist/apps/mobile',
    emptyOutDir: true,
    commonjsOptions: {
      transformMixedEsModules: true,
    },
  },
});
