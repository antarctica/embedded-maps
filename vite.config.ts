/// <reference types="vitest/config" />
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { msw } from 'msw/vite';
import { defineConfig } from 'vite';

const integrationTests = 'src/**/*.integration.test.{ts,tsx}';

// A function, because Vitest writes the project name into each instance.
function inChromium() {
  return {
    setupFiles: ['./src/test/setup.ts'],
    browser: {
      enabled: true,
      headless: true,
      // As the Playwright suite had it. The default is a 414 px wide phone, which clips the
      // 800 × 500 test maps; at that width the app's map did not become ready.
      viewport: { width: 1280, height: 720 },
      provider: playwright({
        // WebGL through ANGLE, even where Chromium blocklists the GPU, for MapView and SceneView.
        launchOptions: { args: ['--ignore-gpu-blocklist', '--use-gl=angle'] },
        contextOptions: { reducedMotion: 'reduce' },
      }),
      instances: [{ browser: 'chromium' as const }],
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  // Relative asset paths, so one build can be served from any path.
  base: './',
  plugins: [
    react(),
    babel({
      presets: [reactCompilerPreset()],
      // Parse the ArcGIS @subclass / @property decorators only. Vite's Oxc transform applies
      // them with TypeScript's experimentalDecorators semantics, from tsconfig.app.json.
      plugins: [['@babel/plugin-syntax-decorators', { legacy: true }]],
    }),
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
          exclude: [integrationTests],
          ...inChromium(),
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          include: [integrationTests],
          globalSetup: ['./src/test/integration.setup.ts'],
          // These tests load the live basemaps and asset service, so allow for network time.
          testTimeout: 30_000,
          expect: { poll: { timeout: 10_000 } },
          retry: 1,
          ...inChromium(),
        },
      },
    ],
  },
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
