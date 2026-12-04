import { afterEach, expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import FullScreenControl from './FullScreenControl';

afterEach(async () => {
  if (document.fullscreenElement) await document.exitFullscreen();
});

test('puts the page in full screen, and takes it out again', async () => {
  const screen = await render(<FullScreenControl />);

  await screen.getByRole('button', { name: 'Full Screen' }).click();

  await expect.poll(() => document.fullscreenElement).toBe(document.documentElement);

  await screen.getByRole('button', { name: 'Exit Full Screen' }).click();

  await expect.poll(() => document.fullscreenElement).toBeNull();
  await expect.element(screen.getByRole('button', { name: 'Full Screen' })).toBeVisible();
});
