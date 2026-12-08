import * as reactiveUtils from '@arcgis/core/core/reactiveUtils';
import type Polyline from '@arcgis/core/geometry/Polyline';
import type SimpleRenderer from '@arcgis/core/renderers/SimpleRenderer';
import { describe, expect, test } from 'vitest';

import { renderBlankMap } from '@/test/map';

import { LabelledGraticuleLayer } from './LabelledGraticuleLayerClass';
import { GRATICULE_DARK_STYLE, GRATICULE_LIGHT_STYLE } from './styles';

async function lines(bounds: { minLatitude: number; maxLatitude: number }): Promise<Polyline[]> {
  const layer = new LabelledGraticuleLayer({ graticuleBounds: bounds });
  const { features } = await layer.queryFeatures();
  return features.map((feature) => feature.geometry as Polyline);
}

function labelColour(layer: LabelledGraticuleLayer): string | undefined {
  return layer.labelingInfo?.[0]?.symbol.color?.toHex();
}

describe('LabelledGraticuleLayer', () => {
  test('keeps every line within the latitude bounds', async () => {
    const graticule = await lines({ minLatitude: -80, maxLatitude: -60 });

    expect(graticule.length).toBeGreaterThan(0);
    for (const line of graticule) {
      expect(line.extent?.ymin).toBeGreaterThanOrEqual(-80);
      expect(line.extent?.ymax).toBeLessThanOrEqual(-60);
    }
  });

  test('draws a line at each latitude bound', async () => {
    const graticule = await lines({ minLatitude: -75.5, maxLatitude: -61.5 });
    const parallels = new Set(
      graticule
        .filter((line) => line.extent?.ymin === line.extent?.ymax)
        .map((line) => line.extent?.ymin),
    );

    expect(parallels).toContain(-75.5);
    expect(parallels).toContain(-61.5);
  });

  test('labels parallels by hemisphere and meridians by side', async () => {
    const layer = new LabelledGraticuleLayer({
      graticuleBounds: { minLatitude: -10, maxLatitude: 10 },
    });
    const { features } = await layer.queryFeatures();
    const labels = new Set(features.map((feature) => String(feature.getAttribute('label'))));

    expect(labels).toContain('10°S');
    expect(labels).toContain('10°N');
    expect(labels).toContain('30°W');
    expect(labels).toContain('30°E');
  });

  test('restyles lines and labels when the style changes', () => {
    const layer = new LabelledGraticuleLayer({ graticuleStyle: GRATICULE_LIGHT_STYLE });
    expect(labelColour(layer)).toBe('#000000');

    layer.graticuleStyle = GRATICULE_DARK_STYLE;

    expect(layer.graticuleStyle).toBe(GRATICULE_DARK_STYLE);
    expect(labelColour(layer)).toBe('#ffffff');
    expect((layer.renderer as SimpleRenderer).symbol?.color?.toHex()).toBe('#808080');
  });

  test('reports changes to its bounds to watchers', () => {
    const layer = new LabelledGraticuleLayer({
      graticuleBounds: { minLatitude: -80, maxLatitude: -60 },
    });
    const seen: number[] = [];
    reactiveUtils.watch(
      () => layer.graticuleBounds,
      (bounds) => seen.push(bounds.minLatitude),
      { sync: true },
    );

    layer.graticuleBounds = { minLatitude: -70, maxLatitude: -60 };

    expect(seen).toEqual([-70]);
  });

  test('draws on a map', async () => {
    const { map } = await renderBlankMap();
    const layer = new LabelledGraticuleLayer({ title: 'graticule-layer' });

    if (!map.map) throw new Error('blank map has no Map');
    map.map.add(layer);
    const layerView = await map.whenLayerView(layer);

    await reactiveUtils.whenOnce(() => !layerView.updating);
    expect(await layerView.queryFeatureCount()).toBeGreaterThan(0);
  });
});
