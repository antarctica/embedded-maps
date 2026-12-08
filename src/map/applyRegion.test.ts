import SpatialReference from '@arcgis/core/geometry/SpatialReference';
import { describe, expect, test } from 'vitest';

import { ARCTIC_BASEMAP_CONFIG } from '@/lib/config/basemap';
import { renderBlankMap } from '@/test/map';

import { applyRegion } from './applyRegion';

describe('applyRegion', () => {
  test('rotates the view and keeps it within the region', async () => {
    const { map } = await renderBlankMap({
      spatialReference: new SpatialReference({ wkid: 5936 }),
    });

    await applyRegion(ARCTIC_BASEMAP_CONFIG)(map.view);

    expect(map.view.rotation).toBe(150);
    expect(map.view.constraints.geometry).toBe(ARCTIC_BASEMAP_CONFIG.viewExtent);
    expect(map.view.constraints.rotationEnabled).toBe(false);
    expect(map.view.constraints.snapToZoom).toBe(true);
  });
});
