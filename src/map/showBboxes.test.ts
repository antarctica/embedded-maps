import * as shapePreservingProjectOperator from '@arcgis/core/geometry/operators/shapePreservingProjectOperator.js';
import Point from '@arcgis/core/geometry/Point';
import SpatialReference from '@arcgis/core/geometry/SpatialReference';
import { beforeAll, describe, expect, test } from 'vitest';

import { ANTARCTIC_BASEMAP_CONFIG, MapProjection } from '@/lib/config/basemap';
import { isOnScreen, renderBlankMap, runStep } from '@/test/map';

import { showBboxes } from './showBboxes';

const antarctic = new SpatialReference({ wkid: 3031 });

beforeAll(async () => {
  await shapePreservingProjectOperator.shapePreservingProjectLoad();
});

describe('showBboxes', () => {
  test('draws the boxes and frames them', async () => {
    const { map } = await renderBlankMap({ spatialReference: antarctic });

    await runStep(
      map,
      showBboxes(
        [
          [-70, -70, -60, -65],
          [-30, -78, -20, -75],
        ],
        MapProjection.ANTARCTIC,
      ),
    );

    expect(map.map?.layers.map((layer) => layer.title).toArray()).toEqual(['bbox-graphics-layer']);
    for (const [longitude, latitude] of [
      [-70, -70],
      [-60, -65],
      [-30, -78],
      [-20, -75],
    ]) {
      expect(isOnScreen(map, new Point({ longitude, latitude }))).toBe(true);
    }
    // Framed to the boxes, not the continent
    expect(isOnScreen(map, new Point({ longitude: 90, latitude: -70 }))).toBe(false);
  });

  test('frames the whole region when asked to', async () => {
    const { map } = await renderBlankMap({ spatialReference: antarctic });

    await runStep(
      map,
      showBboxes([[-70, -70, -60, -65]], MapProjection.ANTARCTIC, { regional: true }),
    );

    const region = ANTARCTIC_BASEMAP_CONFIG.viewExtent.extent;
    expect(map.view.center.x).toBeCloseTo(0, -4);
    expect(map.view.center.y).toBeCloseTo(0, -4);
    expect(map.view.extent.height).toBeGreaterThanOrEqual((region?.height ?? 0) * 0.95);
  });
});
