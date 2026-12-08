import Point from '@arcgis/core/geometry/Point';
import Graphic from '@arcgis/core/Graphic';
import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import { describe, expect, test } from 'vitest';

import { isOnScreen, renderBlankMap, runStep } from '@/test/map';

import { assetEnvelope, assetWhereClause, type FoundAssets, showAssets } from './showAssets';

function found(positions: [number, number][]): FoundAssets {
  const features = positions.map(
    ([longitude, latitude], objectId) =>
      new Graphic({ geometry: new Point({ longitude, latitude }), attributes: { objectId } }),
  );
  const layer = new FeatureLayer({
    title: 'asset-layer',
    source: features,
    objectIdField: 'objectId',
    geometryType: 'point',
    spatialReference: { wkid: 4326 },
  });
  return { layer, features };
}

const rothera: [number, number] = [-68.13, -67.57];
const kingEdwardPoint: [number, number] = [-36.5, -54.28];

describe('assetWhereClause', () => {
  test.each([
    { params: { assetIds: ['a1'], assetTypes: undefined }, where: "asset_id IN ('a1')" },
    { params: { assetIds: undefined, assetTypes: ['5', '6'] }, where: "type_code IN ('5', '6')" },
    {
      params: { assetIds: ['a1', 'b2'], assetTypes: ['5'] },
      where: "(asset_id IN ('a1', 'b2') OR type_code IN ('5'))",
    },
  ])('$where', ({ params, where }) => {
    expect(assetWhereClause(params)).toBe(where);
  });
});

describe('assetEnvelope', () => {
  test('surrounds every asset', () => {
    expect(assetEnvelope(found([rothera, kingEdwardPoint]).features)).toEqual([
      -68.13, -67.57, -36.5, -54.28,
    ]);
  });

  test('is undefined when nothing was found', () => {
    expect(assetEnvelope([])).toBeUndefined();
  });
});

describe('showAssets', () => {
  test('adds the layer and frames the assets', async () => {
    const { map } = await renderBlankMap();
    const assets = found([rothera, kingEdwardPoint]);

    await runStep(map, showAssets(assets, { frame: true, openPopup: false }));

    expect(map.map?.layers.includes(assets.layer)).toBe(true);
    expect(isOnScreen(map, new Point({ longitude: rothera[0], latitude: rothera[1] }))).toBe(true);
    expect(
      isOnScreen(map, new Point({ longitude: kingEdwardPoint[0], latitude: kingEdwardPoint[1] })),
    ).toBe(true);
    expect(map.view.scale).toBeLessThan(50_000_000);
  });

  test('leaves the view alone when another location frames it', async () => {
    const { map } = await renderBlankMap();
    const before = map.view.center.clone();

    await runStep(map, showAssets(found([rothera]), { frame: false, openPopup: false }));

    expect(map.view.center.equals(before)).toBe(true);
  });

  test('still adds the layer when nothing was found, with nothing to do on the view', async () => {
    const { map } = await renderBlankMap();
    const assets = found([]);

    const needsView = await runStep(map, showAssets(assets, { frame: true, openPopup: false }));

    expect(map.map?.layers.includes(assets.layer)).toBe(true);
    expect(needsView).toBe(false);
  });
});
