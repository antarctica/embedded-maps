import { describe, expect, test } from 'vitest';

import { MapProjection } from '@/lib/config/basemap';
import type { BBox } from '@/state/urlState';

import { type LocationParams, resolveLocation, resolveProjection } from './resolveProjection';

const none: LocationParams = { bbox: undefined, points: undefined, centre: undefined };

function projectionFor(params: Partial<LocationParams>, assetEnvelope?: BBox): MapProjection {
  return resolveProjection(resolveLocation({ ...none, ...params }, assetEnvelope));
}

describe('resolveLocation', () => {
  test('a bounding box comes before points', () => {
    expect(resolveLocation({ ...none, bbox: [[-70, -70, -60, -60]], points: [[10, 50]] })).toEqual({
      kind: 'bbox',
      envelope: [-70, -70, -60, -60],
    });
  });

  test('points come before assets', () => {
    expect(
      resolveLocation(
        { ...none, points: [[-68, -67], { longitude: -58, latitude: -62 }] },
        [10, 50, 11, 51],
      ),
    ).toEqual({ kind: 'points', envelope: [-68, -67, -58, -62] });
  });

  test('assets come before the centre', () => {
    expect(resolveLocation({ ...none, centre: [0, 0] }, [10, 50, 11, 51])).toEqual({
      kind: 'assets',
      envelope: [10, 50, 11, 51],
    });
  });

  test('with nothing else, the default centre', () => {
    expect(resolveLocation(none)).toEqual({ kind: 'centre', centre: [-180, -90] });
  });
});

describe('resolveProjection', () => {
  test.each([
    {
      case: 'a bbox around the Antarctic Peninsula',
      params: { bbox: [[-70, -70, -60, -60]] as BBox[] },
      expected: MapProjection.ANTARCTIC,
    },
    {
      case: 'a bbox inside South Georgia',
      params: { bbox: [[-37, -54.5, -36, -54]] as BBox[] },
      expected: MapProjection.SOUTH_GEORGIA,
    },
    {
      case: 'a bbox in the Arctic',
      params: { bbox: [[40, 60, 80, 65]] as BBox[] },
      expected: MapProjection.ARCTIC,
    },
    {
      case: 'a bbox across both polar regions',
      params: { bbox: [[-180, -90, 180, 90]] as BBox[] },
      expected: MapProjection.WORLD,
    },
    {
      case: 'points in the Arctic',
      params: {
        points: [
          [10, 78],
          [20, 79],
        ] as [number, number][],
      },
      expected: MapProjection.ARCTIC,
    },
    {
      case: 'a centre in the Antarctic',
      params: { centre: [0, -75] as [number, number] },
      expected: MapProjection.ANTARCTIC,
    },
    {
      case: 'a centre in Europe',
      params: { centre: [0, 45] as [number, number] },
      expected: MapProjection.WORLD,
    },
    { case: 'no location', params: {}, expected: MapProjection.ANTARCTIC },
  ])('$case: $expected', ({ params, expected }) => {
    expect(projectionFor(params)).toBe(expected);
  });

  test('Arctic assets beside Antarctic points: the points decide', () => {
    expect(projectionFor({ points: [[0, -75]] }, [10, 78, 20, 79])).toBe(MapProjection.ANTARCTIC);
  });

  test('assets alone decide', () => {
    expect(projectionFor({}, [10, 78, 20, 79])).toBe(MapProjection.ARCTIC);
  });
});
