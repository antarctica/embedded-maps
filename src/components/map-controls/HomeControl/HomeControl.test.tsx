import Point from '@arcgis/core/geometry/Point';
import Viewpoint from '@arcgis/core/Viewpoint';
import { expect, test } from 'vitest';

import { renderWithBlankMap } from '@/test/map';

import HomeControl from './HomeControl';

const home = new Viewpoint({
  targetGeometry: new Point({ longitude: -68.13, latitude: -67.57 }),
  scale: 5_000_000,
});

test('returns the map to its starting view', async () => {
  const { screen, map } = await renderWithBlankMap(<HomeControl viewpoint={home} />);
  await map.view.goTo({ center: [100, 40], scale: 50_000_000 }, { animate: false });

  await screen.getByRole('button', { name: 'Home' }).click();

  await expect
    .poll(() => map.view.center.longitude ?? 0, { timeout: 5_000 })
    .toBeCloseTo(-68.13, 1);
  expect(map.view.center.latitude).toBeCloseTo(-67.57, 1);
  expect(map.view.scale).toBeCloseTo(5_000_000, -4);
});

test('is disabled until the starting view is known', async () => {
  const { screen } = await renderWithBlankMap(<HomeControl />);

  await expect.element(screen.getByRole('button', { name: 'Home' })).toBeDisabled();
});
