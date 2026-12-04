import { describe, expect, test } from 'vitest';

import { renderBlankMap, runStep } from '@/test/map';

import { centreOn } from './centreOn';

describe('centreOn', () => {
  test('centres the view on a longitude and latitude', async () => {
    const { map } = await renderBlankMap();

    await runStep(map, centreOn([24, 34.5]));

    expect(map.view.center.longitude).toBeCloseTo(24, 3);
    expect(map.view.center.latitude).toBeCloseTo(34.5, 3);
  });
});
