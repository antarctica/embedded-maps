import { describe, expect, test } from 'vitest';

import { LabelledGraticuleLayer } from '@/lib/arcgis/customlayers/GraticuleLayer/LabelledGraticuleLayerClass';
import { MapProjection } from '@/lib/config/basemap';
import { renderBlankMap, runStep } from '@/test/map';

import { addGraticule } from './addGraticule';

describe('addGraticule', () => {
  test.each([
    { projection: MapProjection.ANTARCTIC, bounds: { minLatitude: -90, maxLatitude: -50 } },
    { projection: MapProjection.ARCTIC, bounds: { minLatitude: 50, maxLatitude: 90 } },
    { projection: MapProjection.WORLD, bounds: { minLatitude: -90, maxLatitude: 90 } },
  ])('covers the $projection region’s latitudes', async ({ projection, bounds }) => {
    const { map } = await renderBlankMap();

    const needsView = await runStep(map, addGraticule(projection));

    const layer = map.map?.layers.at(0);
    expect(layer).toBeInstanceOf(LabelledGraticuleLayer);
    expect((layer as LabelledGraticuleLayer).graticuleBounds).toEqual(bounds);
    expect(needsView).toBe(false);
  });
});
