import type Point from '@arcgis/core/geometry/Point';
import type FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import type GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import EsriMap from '@arcgis/core/Map';
import type SimpleMarkerSymbol from '@arcgis/core/symbols/SimpleMarkerSymbol';
import { describe, expect, test } from 'vitest';

import { buildGlobe, type GlobeStepParams } from './globeSteps';

const none: GlobeStepParams = {
  bbox: undefined,
  points: undefined,
  assetIds: undefined,
  assetTypes: undefined,
};

async function globeFor(params: Partial<GlobeStepParams>): Promise<EsriMap> {
  const map = new EsriMap();
  const { viewSteps, errors } = await buildGlobe(map, { ...none, ...params });
  expect(viewSteps).toEqual([]);
  expect(errors).toEqual([]);
  return map;
}

function graphicsLayer(map: EsriMap, index: number): GraphicsLayer {
  return map.layers.at(index) as GraphicsLayer;
}

describe('buildGlobe', () => {
  test('uses the satellite basemap and adds nothing else when the URL has no features', async () => {
    const map = await globeFor({});

    expect(map.basemap?.id).toBe('satellite');
    expect(map.layers.length).toBe(0);
  });

  test('adds assets, then boxes, then points', async () => {
    const map = await globeFor({
      assetIds: ['01JDRYA4KQ'],
      bbox: [[-70, -70, -60, -65]],
      points: [[-68.13, -67.57]],
    });

    expect(map.layers.length).toBe(3);
    expect((map.layers.at(0) as FeatureLayer).definitionExpression).toBe(
      "asset_id IN ('01JDRYA4KQ')",
    );
    expect(map.layers.at(1)?.id).toBe('bboxVisualizationLayer');
    expect(graphicsLayer(map, 2).graphics.length).toBe(1);
  });

  test('draws a large box as a shaded mesh with an outline', async () => {
    const map = await globeFor({ bbox: [[-80, -80, -40, -60]] });

    const geometries = graphicsLayer(map, 0).graphics.map((graphic) => graphic.geometry?.type);
    expect(geometries.toArray()).toEqual(['mesh', 'polyline']);
  });

  test('draws a small box as a point at its centre', async () => {
    const map = await globeFor({ bbox: [[-37, -55, -35, -54]] });

    const [graphic] = graphicsLayer(map, 0).graphics.toArray();
    const point = graphic?.geometry as Point | undefined;
    expect(point?.longitude).toBe(-36);
    expect(point?.latitude).toBe(-54.5);
  });

  test('keeps a styled point’s colour', async () => {
    const map = await globeFor({ points: [{ longitude: -58.4, latitude: -62.2, color: 'red' }] });

    const symbol = graphicsLayer(map, 0).graphics.at(0)?.symbol as SimpleMarkerSymbol;
    expect(symbol.color.toHex()).toBe('#ff0000');
  });
});
