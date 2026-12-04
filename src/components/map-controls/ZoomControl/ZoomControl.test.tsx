import { expect, test } from 'vitest';

import { renderWithBlankMap } from '@/test/map';

import ZoomControl from './ZoomControl';

test('zooms the map in', async () => {
  const { screen, map } = await renderWithBlankMap(<ZoomControl />);
  const startScale = map.view.scale;

  await screen.getByRole('button', { name: 'Zoom In' }).click();

  await expect.poll(() => map.view.scale).toBeLessThan(startScale);
});

test('zooms the map out', async () => {
  const { screen, map } = await renderWithBlankMap(<ZoomControl />);
  await map.view.goTo({ zoom: 5 }, { animate: false });
  const startScale = map.view.scale;

  await screen.getByRole('button', { name: 'Zoom Out' }).click();

  await expect.poll(() => map.view.scale).toBeGreaterThan(startScale);
});

test('disables zoom in at the closest zoom', async () => {
  const { screen, map } = await renderWithBlankMap(<ZoomControl />);

  await map.view.goTo({ scale: 1 }, { animate: false });

  await expect.element(screen.getByRole('button', { name: 'Zoom In' })).toBeDisabled();
  await expect.element(screen.getByRole('button', { name: 'Zoom Out' })).toBeEnabled();
});

test('disables zoom out at the widest zoom', async () => {
  const { screen, map } = await renderWithBlankMap(<ZoomControl />);

  await map.view.goTo({ scale: 10_000_000_000 }, { animate: false });

  await expect.element(screen.getByRole('button', { name: 'Zoom Out' })).toBeDisabled();
  await expect.element(screen.getByRole('button', { name: 'Zoom In' })).toBeEnabled();
});
