import Point from '@arcgis/core/geometry/Point';
import { describe, expect, test, vi } from 'vitest';

import { isEsriPoint } from '@/lib/arcgis/util/geometry';
import { ASSETIDFIELDNAME } from '@/lib/config/assetLayer';
import { findAssets } from '@/map/showAssets';
import type { BBox } from '@/state/urlState';
import { renderApp } from '@/test/app';
import { accessibilityViolations } from '@/test/axe';
import { isOnScreen } from '@/test/map';

function layerTitles(map: HTMLArcgisMapElement): (string | null | undefined)[] {
  return map.map?.layers.map((layer) => layer.title).toArray() ?? [];
}

function corners([minLon, minLat, maxLon, maxLat]: BBox): Point[] {
  return [
    [minLon, minLat],
    [minLon, maxLat],
    [maxLon, minLat],
    [maxLon, maxLat],
  ].map(([longitude, latitude]) => new Point({ longitude, latitude }));
}

/** Assets the live service has now, so the tests hold wherever the assets are. */
async function liveAssets() {
  const { features } = await findAssets({ assetIds: undefined, assetTypes: ['98', '62'] });
  return features.filter((feature) => feature.geometry && isEsriPoint(feature.geometry));
}

describe('regions', () => {
  test.each([
    { region: 'Antarctic', bbox: [-70, -70, -60, -65], wkid: 3031, rotation: 0 },
    { region: 'Arctic', bbox: [10, 70, 30, 80], wkid: 5936, rotation: 150 },
    { region: 'South Georgia', bbox: [-37.5, -54.8, -36.4, -54.0], wkid: 3762, rotation: 0 },
    { region: 'world', bbox: [24, 34.5, 28, 39], wkid: 102100, rotation: 0 },
  ] satisfies { region: string; bbox: BBox; wkid: number; rotation: number }[])(
    'opens a $region bbox in its projection, framed',
    async ({ bbox, wkid, rotation }) => {
      const { map } = await renderApp(`?bbox=${JSON.stringify(bbox)}`);

      expect(map.view.spatialReference.wkid).toBe(wkid);
      expect(map.view.rotation).toBeCloseTo(rotation);
      expect(layerTitles(map)).toContain('bbox-graphics-layer');
      for (const corner of corners(bbox)) {
        expect(isOnScreen(map, corner)).toBe(true);
      }
    },
  );
});

test('frames the points', async () => {
  const points = [
    [0, -55],
    [50, -85],
  ];
  const { map } = await renderApp(`?points=${JSON.stringify(points)}`);

  expect(map.view.spatialReference.wkid).toBe(3031);
  expect(layerTitles(map)).toContain('point-graphics-layer');
  for (const [longitude, latitude] of points) {
    expect(isOnScreen(map, new Point({ longitude, latitude }))).toBe(true);
  }
});

describe('centre, zoom and scale', () => {
  test('centres on the centre at the scale', async () => {
    const { map } = await renderApp('?centre=[24,34.5]&scale=500000');

    expect(map.view.center.longitude).toBeCloseTo(24, 1);
    expect(map.view.center.latitude).toBeCloseTo(34.5, 1);
    // The view snaps to the nearest zoom level.
    expect(map.view.scale).toBeGreaterThan(250_000);
    expect(map.view.scale).toBeLessThan(1_000_000);
  });

  test('zoom wins over scale', async () => {
    const { map } = await renderApp('?centre=[24,34.5]&scale=500000&zoom=6');

    expect(map.view.zoom).toBe(6);
  });
});

describe('assets', () => {
  test('frames the assets of the types asked for', async ({ skip }) => {
    const assets = await liveAssets();
    if (assets.length === 0) skip('the asset service has no snowmobiles or aeroplanes now');

    const { map } = await renderApp('?asset-type=98&asset-type=62');

    expect(layerTitles(map)).toContain('asset-layer');
    for (const asset of assets) {
      expect(isOnScreen(map, asset.geometry as Point)).toBe(true);
    }
  });

  test('opens the popup on the asset asked for', async ({ skip }) => {
    const [asset] = await liveAssets();
    if (!asset) skip('the asset service has no snowmobiles or aeroplanes now');
    const assetId = String(asset?.getAttribute(ASSETIDFIELDNAME));

    const { map, screen } = await renderApp(`?asset-id=${assetId}&asset-force-popup`);

    expect(isOnScreen(map, asset?.geometry as Point)).toBe(true);
    const popup = screen.container.querySelector('arcgis-popup');
    await vi.waitFor(() => {
      expect(popup?.open).toBe(true);
    });
    expect(
      popup?.features.map((feature) => String(feature.getAttribute(ASSETIDFIELDNAME))),
    ).toEqual([assetId]);
  });
});

describe('controls', () => {
  test('shows zoom and home by default, not full screen', async () => {
    const { screen } = await renderApp('');

    await expect.element(screen.getByRole('button', { name: 'Zoom In' })).toBeVisible();
    await expect.element(screen.getByRole('button', { name: 'Home' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Full Screen' }).query()).toBeNull();
  });

  test('shows only the controls asked for', async () => {
    const { screen } = await renderApp('?ctrl-zoom=false&ctrl-reset=false&ctrl-fullscreen');

    await expect.element(screen.getByRole('button', { name: 'Full Screen' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Zoom In' }).query()).toBeNull();
    expect(screen.getByRole('button', { name: 'Home' }).query()).toBeNull();
  });
});

test.each(['bsk1', 'bsk2'])('applies the %s theme', async (theme) => {
  await renderApp(`?theme=${theme}`);

  expect(document.documentElement.dataset.theme).toBe(theme);
});

test('draws the graticule when asked to', async () => {
  const { map } = await renderApp('?ctrl-graticule');

  expect(layerTitles(map)).toContain('graticule-layer');
});

test('shows the globe overview when asked to', async () => {
  const { screen } = await renderApp('?globe-overview');

  const scene = await vi.waitUntil(
    () => screen.container.querySelector<HTMLArcgisSceneElement>('arcgis-scene[data-ready="true"]'),
    { timeout: 20_000 },
  );
  expect(scene.view.spatialReference.isWGS84 || scene.view.spatialReference.isWebMercator).toBe(
    true,
  );
});

// The pages the Playwright suite checked, one per feature that adds its own markup.
test.each([
  '',
  '?ctrl-fullscreen',
  '?theme=bsk1',
  '?ctrl-graticule',
  '?globe-overview',
  '?asset-type=98&asset-type=62&asset-force-popup',
])('has no WCAG A or AA violations at "%s"', async (search) => {
  const { screen } = await renderApp(search);

  expect(await accessibilityViolations(screen.container)).toEqual([]);
});

test('opens a region again after an earlier map of it is removed', async () => {
  const first = await renderApp('');
  await first.screen.unmount();

  const { map } = await renderApp('');

  expect(map.map?.basemap?.baseLayers.length).toBeGreaterThan(0);
});
