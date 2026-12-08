import * as reactiveUtils from '@arcgis/core/core/reactiveUtils';
import Extent from '@arcgis/core/geometry/Extent';
import Point from '@arcgis/core/geometry/Point';
import Polygon from '@arcgis/core/geometry/Polygon';
import SpatialReference from '@arcgis/core/geometry/SpatialReference';
import type FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import { describe, expect, test } from 'vitest';

import { renderBlankMap } from '@/test/map';

import { createScaleAwarePolygonLayer, scaleAtPixelSize } from './createScaleAwarePolygonLayer';

function square(centreX: number, centreY: number, side: number, wkid: number): Polygon {
  return Polygon.fromExtent(
    new Extent({
      xmin: centreX - side / 2,
      ymin: centreY - side / 2,
      xmax: centreX + side / 2,
      ymax: centreY + side / 2,
      spatialReference: new SpatialReference({ wkid }),
    }),
  );
}

function screenDiagonal(map: HTMLArcgisMapElement, extent: Extent): number {
  const corner = (x: number, y: number) =>
    map.toScreen(new Point({ x, y, spatialReference: extent.spatialReference }));
  const a = corner(extent.xmin, extent.ymin);
  const b = corner(extent.xmax, extent.ymax);
  if (!a || !b) throw new Error('extent is off screen');
  return Math.hypot(b.x - a.x, b.y - a.y);
}

// Opacity of the map pixel under a polygon's centre: the marker is opaque, the fill is not.
async function opacityAtCentre(map: HTMLArcgisMapElement, polygon: Polygon): Promise<number> {
  const centre = polygon.extent?.center;
  const point = centre ? map.toScreen(centre) : null;
  if (!point) throw new Error('polygon centre is off screen');
  const { data } = await map.view.takeScreenshot({ format: 'png' });
  const ratio = data.width / map.clientWidth;
  const x = Math.round(point.x * ratio);
  const y = Math.round(point.y * ratio);
  return data.data[(y * data.width + x) * 4 + 3] ?? 0;
}

async function settled(map: HTMLArcgisMapElement, layer: FeatureLayer): Promise<void> {
  const layerView = await map.whenLayerView(layer);
  await reactiveUtils.whenOnce(() => !map.updating && !layerView.updating);
}

describe('scaleAtPixelSize', () => {
  test.each([
    { projection: 'Web Mercator', wkid: 3857, centre: [0, 0] },
    { projection: 'Antarctic polar stereographic', wkid: 3031, centre: [0, 1_500_000] },
  ])(
    'gives the scale at which a polygon spans that many pixels ($projection)',
    async ({ wkid, centre: [x = 0, y = 0] }) => {
      const { map } = await renderBlankMap({ spatialReference: new SpatialReference({ wkid }) });
      const polygon = square(x, y, 50_000, wkid);
      const extent = polygon.extent;
      if (!extent) throw new Error('polygon has no extent');

      await map.goTo(
        { target: extent.center, scale: scaleAtPixelSize(extent, 40) },
        { animate: false },
      );

      expect(screenDiagonal(map, extent)).toBeCloseTo(40, 0);
    },
  );
});

describe('createScaleAwarePolygonLayer', () => {
  test('shows each polygon as a marker until it is large enough on screen', async () => {
    const { map } = await renderBlankMap();
    const large = square(-200_000, 0, 200_000, 3857);
    const small = square(200_000, 0, 2_000, 3857);
    const layer = createScaleAwarePolygonLayer({ polygons: [large, small] });
    if (!map.map || !large.extent || !small.extent) throw new Error('test setup failed');
    map.map.add(layer);

    // The large polygon spans 40 px, the small one 0.4 px.
    await map.goTo(
      { target: [large, small], scale: scaleAtPixelSize(large.extent, 40) },
      { animate: false },
    );
    await settled(map, layer);
    expect(await opacityAtCentre(map, large)).toBeLessThan(128);
    expect(await opacityAtCentre(map, small)).toBeGreaterThan(200);

    // Zoomed in on the small polygon until it spans 40 px.
    await map.goTo(
      { target: small.extent.center, scale: scaleAtPixelSize(small.extent, 40) },
      { animate: false },
    );
    await settled(map, layer);
    expect(await opacityAtCentre(map, small)).toBeLessThan(128);
  });

  // Large polygons hit an SDK bug that drew the marker over the fill at every scale.
  test.each([
    { projection: 'Web Mercator', wkid: 3857, side: 2_000_000 },
    { projection: 'Web Mercator, just under the SDK limit', wkid: 3857, side: 540_000 },
    { projection: 'Antarctic polar stereographic', wkid: 3031, side: 2_000_000 },
    { projection: 'Antarctic, just under the SDK limit', wkid: 3031, side: 540_000 },
  ])('shows a large polygon without a marker ($projection)', async ({ wkid, side }) => {
    const { map } = await renderBlankMap({ spatialReference: new SpatialReference({ wkid }) });
    const polygon = square(0, 0, side, wkid);
    const layer = createScaleAwarePolygonLayer({ polygons: [polygon] });
    if (!map.map || !polygon.extent) throw new Error('test setup failed');
    map.map.add(layer);

    await map.goTo(
      { target: polygon.extent.center, scale: scaleAtPixelSize(polygon.extent, 40) },
      { animate: false },
    );
    await settled(map, layer);
    expect(await opacityAtCentre(map, polygon)).toBeLessThan(128);
  });
});
