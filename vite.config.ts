/// <reference types="vitest/config" />
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { msw } from 'msw/vite';
import { defineConfig, loadEnv } from 'vite';

// https://vitejs.dev/config/
export default ({ mode }: { mode: string }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return defineConfig({
    plugins: [
      react(),
      babel({
        presets: [reactCompilerPreset()],
        // Parse the ArcGIS @subclass / @property decorators only. Vite's Oxc transform applies
        // them with TypeScript's experimentalDecorators semantics, from tsconfig.app.json.
        plugins: [['@babel/plugin-syntax-decorators', { legacy: true }]],
      }),
      tanstackRouter(),
      tailwindcss(),
      msw(),
    ],
    resolve: {
      tsconfigPaths: true,
    },
    test: {
      projects: [
        {
          extends: true,
          test: {
            name: 'browser',
            include: ['src/**/*.test.{ts,tsx}'],
            setupFiles: ['./src/test/setup.ts'],
            browser: {
              enabled: true,
              headless: true,
              provider: playwright(),
              instances: [{ browser: 'chromium' }],
            },
          },
        },
      ],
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
