import { expect, test } from 'vitest';

import { renderWithBlankMap } from '@/test/map';

import ScaleControl from './ScaleControl';

function scaleText(map: HTMLArcgisMapElement): string {
  const bar = map.querySelector('arcgis-scale-bar');
  return bar?.shadowRoot?.textContent ?? bar?.textContent ?? '';
}

test('shows the scale in metric and imperial units, and follows the zoom', async () => {
  const { map } = await renderWithBlankMap(<ScaleControl />);
  await map.view.goTo({ zoom: 6 }, { animate: false });

  await expect.poll(() => scaleText(map)).toMatch(/km/);
  expect(scaleText(map)).toMatch(/mi/);
  const before = scaleText(map);

  await map.view.goTo({ zoom: 12 }, { animate: false });

  await expect.poll(() => scaleText(map)).not.toBe(before);
});
