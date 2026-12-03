/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react-swc';
import { defineConfig, loadEnv } from 'vite';

// https://vitejs.dev/config/
export default ({ mode }: { mode: string }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return defineConfig({
    plugins: [react({ tsDecorators: true }), tanstackRouter(), tailwindcss()],
    resolve: {
      tsconfigPaths: true,
    },
    test: {
      globals: true,
      setupFiles: './src/test/setup.tsx',
      environment: 'jsdom',
      dir: './src',
      restoreMocks: true,
    },
    base: env.VITE_BASE_PATH,
    build: {
      // The ArcGIS Maps SDK 5.2 supported browsers. Update alongside @arcgis/core.
      // https://developers.arcgis.com/javascript/latest/system-requirements/
      target: ['chrome154', 'edge154', 'firefox153', 'safari26', 'ios26'],
    },
    server: {
      host: true, // needed for docker
      port: 5173,
    },
  });
};
