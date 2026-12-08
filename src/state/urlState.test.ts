import { withNuqsTestingAdapter } from 'nuqs/adapters/testing';
import { describe, expect, test } from 'vitest';
import { renderHook } from 'vitest-browser-react';

import { type MapParams, useMapParams } from './urlState';

async function paramsFor(searchParams: string): Promise<MapParams> {
  const { result } = await renderHook(() => useMapParams(), {
    wrapper: withNuqsTestingAdapter({ searchParams }),
  });
  return result.current;
}

describe('useMapParams', () => {
  test('uses the documented defaults when the URL has no parameters', async () => {
    expect(await paramsFor('')).toEqual({
      zoom: undefined,
      scale: undefined,
      centre: [-180, -90],
      bbox: undefined,
      bboxForceRegionalExtent: false,
      points: undefined,
      portalItemIds: undefined,
      showZoomButton: true,
      showResetButton: true,
      showFullscreenButton: false,
      theme: 'bsk2',
      showGlobeOverview: false,
      assetIds: undefined,
      assetTypes: undefined,
      assetForcePopup: false,
      showGraticule: false,
    });
  });

  test.each([
    { search: '?ctrl-fullscreen', expected: true },
    { search: '?ctrl-fullscreen=true', expected: true },
    { search: '?ctrl-fullscreen=false', expected: false },
    { search: '?ctrl-fullscreen=yes', expected: false },
  ])('reads a flag: $search', async ({ search, expected }) => {
    expect((await paramsFor(search)).showFullscreenButton).toBe(expected);
  });

  test.each([
    { search: '?ctrl-zoom=false', key: 'showZoomButton', expected: false },
    { search: '?ctrl-reset=false', key: 'showResetButton', expected: false },
    { search: '?globe-overview', key: 'showGlobeOverview', expected: true },
    { search: '?ctrl-graticule', key: 'showGraticule', expected: true },
    { search: '?asset-force-popup', key: 'assetForcePopup', expected: true },
    { search: '?bbox-force-regional-extent', key: 'bboxForceRegionalExtent', expected: true },
  ] as const)('maps $search to $key', async ({ search, key, expected }) => {
    expect((await paramsFor(search))[key]).toBe(expected);
  });

  test.each([
    { search: '?zoom=6', expected: { zoom: 6, scale: undefined } },
    { search: '?scale=500000', expected: { zoom: undefined, scale: 500000 } },
    { search: '?zoom=6&scale=500000', expected: { zoom: 6, scale: undefined } },
    { search: '?zoom=near', expected: { zoom: undefined, scale: undefined } },
  ])('reads zoom and scale, zoom first: $search', async ({ search, expected }) => {
    expect(await paramsFor(search)).toMatchObject(expected);
  });

  test.each([
    { search: '?centre=[24,34.5]', expected: [24, 34.5] },
    { search: '?centre=[24]', expected: [-180, -90] },
    { search: '?centre=south', expected: [-180, -90] },
  ])('reads the centre, or the default if invalid: $search', async ({ search, expected }) => {
    expect((await paramsFor(search)).centre).toEqual(expected);
  });

  test.each([
    { search: '?bbox=[-180,-90,180,-60]', expected: [[-180, -90, 180, -60]] },
    {
      search: '?bbox=[[24,34.5,28,39],[170,60,-170,80]]',
      expected: [
        [24, 34.5, 28, 39],
        [170, 60, -170, 80],
      ],
    },
    { search: '?bbox=[1,2,3]', expected: undefined },
  ])('reads one bounding box or many: $search', async ({ search, expected }) => {
    expect((await paramsFor(search)).bbox).toEqual(expected);
  });

  test.each([
    { search: '?points=[-68.13,-67.57]', expected: [[-68.13, -67.57]] },
    {
      search:
        '?points=[[-68.13,-67.57],{"longitude":-58.4,"latitude":-62.2,"color":"red","size":12}]',
      expected: [[-68.13, -67.57], { longitude: -58.4, latitude: -62.2, color: 'red', size: 12 }],
    },
    { search: '?points={"longitude":-58.4}', expected: undefined },
  ])('reads one point or many, plain or styled: $search', async ({ search, expected }) => {
    expect((await paramsFor(search)).points).toEqual(expected);
  });

  test.each([
    {
      search: '?layers=0d6f2bd2cd0c4e6da3bd57d6ea2bde4c',
      expected: ['0d6f2bd2cd0c4e6da3bd57d6ea2bde4c'],
    },
    { search: '?layers=["a1","b2"]', expected: ['a1', 'b2'] },
  ])('reads one portal layer or many: $search', async ({ search, expected }) => {
    expect((await paramsFor(search)).portalItemIds).toEqual(expected);
  });

  test.each([
    { search: '?asset-id=01JDRYA4KQ', expected: { assetIds: ['01JDRYA4KQ'] } },
    {
      search: '?asset-id=["01JDRYA4KQ","01JDRYA4KR"]',
      expected: { assetIds: ['01JDRYA4KQ', '01JDRYA4KR'] },
    },
    { search: '?asset-type=5', expected: { assetTypes: ['5'] } },
    { search: '?asset-type=[5,6]', expected: { assetTypes: ['5', '6'] } },
  ])('reads assets by id or type: $search', async ({ search, expected }) => {
    expect(await paramsFor(search)).toMatchObject(expected);
  });

  test.each([
    { search: '?theme=bsk1', expected: 'bsk1' },
    { search: '?theme=bsk3', expected: 'bsk2' },
  ])('reads the theme, or the default if unknown: $search', async ({ search, expected }) => {
    expect((await paramsFor(search)).theme).toBe(expected);
  });

  test('assets replace the bounding box and the centre', async () => {
    expect(
      await paramsFor('?asset-id=01JDRYA4KQ&bbox=[-180,-90,180,-60]&centre=[24,34.5]'),
    ).toMatchObject({ assetIds: ['01JDRYA4KQ'], bbox: undefined, centre: undefined });
  });

  test('a bounding box replaces the centre', async () => {
    expect(await paramsFor('?bbox=[24,34.5,28,39]&centre=[24,34.5]')).toMatchObject({
      bbox: [[24, 34.5, 28, 39]],
      centre: undefined,
    });
  });

  test('points replace the centre', async () => {
    expect(await paramsFor('?points=[-68.13,-67.57]&centre=[24,34.5]')).toMatchObject({
      points: [[-68.13, -67.57]],
      centre: undefined,
    });
  });
});
