/// <reference types="vitest/config" />
import path from 'node:path';

import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { msw } from 'msw/vite';
import { defineConfig } from 'vite';
import type { BrowserCommand, BrowserConfigOptions } from 'vitest/node';

const integrationTests = 'src/**/*.integration.test.{ts,tsx}';
// Screenshots differ by platform, fonts and GPU, so these run only in the pinned Playwright
// image: `npm run test:visual` locally, and the CI test job.
const visualTests = 'src/**/*.visual.test.{ts,tsx}';

// Playwright's own HAR replay, as the Playwright suite used it. UPDATE_HARS=true records the
// HAR again from the live service; Playwright writes it when the browser context closes.
const routeFromHar: BrowserCommand<[har: string, url: string]> = async (
  { context, project },
  har,
  url,
) => {
  await context.routeFromHAR(path.resolve(project.config.root, har), {
    url,
    update: process.env.UPDATE_HARS === 'true',
    updateContent: 'attach',
  });
};

const unrouteHar: BrowserCommand<[url: string]> = async ({ context }, url) => {
  await context.unroute(url);
};

// A function, because Vitest writes the project name into each instance.
function inChromium({
  setupFile = './src/test/setup.ts',
  ...browser
}: Pick<BrowserConfigOptions, 'expect' | 'commands'> & { setupFile?: string } = {}) {
  return {
    setupFiles: [setupFile],
    browser: {
      ...browser,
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
          exclude: [integrationTests, visualTests],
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
      {
        extends: true,
        test: {
          name: 'visual',
          include: [visualTests],
          testTimeout: 30_000,
          ...inChromium({
            // No MSW: Playwright serves the HARs, and a service worker would hide requests from it.
            setupFile: './src/test/setup.visual.ts',
            commands: { routeFromHar, unrouteHar },
            expect: {
              toMatchScreenshot: {
                comparatorName: 'pixelmatch',
                // As the Playwright suite had it, for whole pages on live basemaps.
                comparatorOptions: { allowedMismatchedPixels: 200 },
              },
            },
          }),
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
