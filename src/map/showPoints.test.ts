import Point from '@arcgis/core/geometry/Point';
import type GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import type SimpleMarkerSymbol from '@arcgis/core/symbols/SimpleMarkerSymbol';
import { describe, expect, test } from 'vitest';

import { isOnScreen, renderBlankMap, runStep } from '@/test/map';

import { showPoints } from './showPoints';

describe('showPoints', () => {
  test('draws each point, with its own colour and size, and frames them all', async () => {
    const { map } = await renderBlankMap();

    await runStep(
      map,
      showPoints([[-68.13, -67.57], { longitude: -58.4, latitude: -62.2, color: 'red', size: 12 }]),
    );

    const layer = map.map?.layers.at(0) as GraphicsLayer | undefined;
    const symbols = layer?.graphics.map((graphic) => graphic.symbol as SimpleMarkerSymbol);
    expect(symbols?.at(1)?.color.toHex()).toBe('#ff0000');
    expect(symbols?.at(1)?.size).toBe(12);
    expect(symbols?.at(0)?.color.toHex()).not.toBe('#ff0000');
    expect(isOnScreen(map, new Point({ longitude: -68.13, latitude: -67.57 }))).toBe(true);
    expect(isOnScreen(map, new Point({ longitude: -58.4, latitude: -62.2 }))).toBe(true);
    expect(map.view.scale).toBeLessThan(50_000_000);
  });
});
