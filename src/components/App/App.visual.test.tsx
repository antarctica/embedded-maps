import { afterEach, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';

import { renderApp } from '@/test/app';
import { routeFromHar } from '@/test/har';

// The whole embed as a visitor sees it: basemap, overlays, controls and attribution together.
// One page per look the design has to get right. Basemaps are live, as in the Playwright suite.

const screen = { width: 1280, height: 720 };
// The asset layer's queries, as the Playwright suite routed them.
const assetService =
  '**/tPxy1hrFDhJfZ0Mf/arcgis/rest/services/ats_latest_assets_position/FeatureServer/0/*';

afterEach(() => {
  vi.useRealTimers();
});

async function openPage(search: string): Promise<void> {
  await renderApp(search, { size: screen });
}

async function whenGlobeReady(): Promise<void> {
  await vi.waitUntil(() => document.querySelector('arcgis-scene[data-ready="true"]'), {
    timeout: 20_000,
  });
}

test('the default embed', async () => {
  await openPage('');

  await expect.element(page.elementLocator(document.body)).toMatchScreenshot('default');
});

test('the bsk1 theme with every control', async () => {
  await openPage('?theme=bsk1&ctrl-fullscreen');

  await expect.element(page.elementLocator(document.body)).toMatchScreenshot('theme-bsk1');
});

test('the Arctic with the graticule', async () => {
  await openPage('?bbox=[-180,60,180,90]&ctrl-graticule');

  await expect.element(page.elementLocator(document.body)).toMatchScreenshot('arctic-graticule');
});

test('styled points with the globe overview', async () => {
  const points = [
    { longitude: 167.15, latitude: -77.53, color: '#ff4400', size: 12 },
    { longitude: -68.125, latitude: -67.567, color: '#0044ff', size: 15 },
    [106.8, -75.1],
  ];
  await openPage(`?points=${encodeURIComponent(JSON.stringify(points))}&globe-overview`);
  await whenGlobeReady();

  await expect.element(page.elementLocator(document.body)).toMatchScreenshot('points-globe');
});

test('an asset with its popup open', async () => {
  // Recorded asset positions, so the screenshot does not move with the asset, and a fixed
  // clock, because the popup says how long ago the position was recorded. The clock is set far
  // ahead, so it stays after every recording. Only Date is faked: the map needs real timers.
  await routeFromHar('asset-force-popup/asset-force-popup.har', assetService);
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2099-01-01T00:00:00Z') });
  await openPage('?asset-id=01JDRYA33CJZ8FQGAJBTFJS4P7&zoom=8&asset-force-popup');
  await vi.waitUntil(() => document.querySelector('arcgis-popup')?.open, { timeout: 10_000 });

  await expect.element(page.elementLocator(document.body)).toMatchScreenshot('asset-popup');
});
