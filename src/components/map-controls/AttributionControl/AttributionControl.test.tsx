import { expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import { AttributionControl } from './AttributionControl';

const long = Array.from({ length: 20 }, (_, index) => `Data provider ${String(index)}`).join(' | ');

function renderAt(width: number, attribution: string) {
  return render(
    <div className="relative h-20" style={{ width }}>
      <AttributionControl attribution={attribution} />
    </div>,
  );
}

test('shows short attribution as plain text', async () => {
  const screen = await renderAt(800, 'Esri, BAS');

  await expect.element(screen.getByText('Esri, BAS')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Expand attribution' }).query()).toBeNull();
});

test('offers to expand attribution that does not fit, and to collapse it again', async () => {
  const screen = await renderAt(300, long);

  await screen.getByRole('button', { name: 'Expand attribution' }).click();

  await expect
    .element(screen.getByRole('button', { name: 'Collapse attribution' }))
    .toHaveAttribute('aria-expanded', 'true');
});

test('re-measures when the attribution changes', async () => {
  const screen = await renderAt(300, 'Esri');
  expect(screen.getByRole('button', { name: 'Expand attribution' }).query()).toBeNull();

  await screen.rerender(
    <div className="relative h-20" style={{ width: 300 }}>
      <AttributionControl attribution={long} />
    </div>,
  );

  await expect.element(screen.getByRole('button', { name: 'Expand attribution' })).toBeVisible();
});
