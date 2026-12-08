import Viewpoint from '@arcgis/core/Viewpoint.js';
import { expect, test } from 'vitest';
import { renderHook } from 'vitest-browser-react';

import { useWatchState } from './useWatchState';

test('returns the current value on the first render', async () => {
  const viewpoint = new Viewpoint({ scale: 1000 });

  const { result } = await renderHook(() => useWatchState(() => viewpoint.scale, [viewpoint]));

  expect(result.current).toBe(1000);
});

test('updates when the watched property changes', async () => {
  const viewpoint = new Viewpoint({ scale: 1000 });
  const { result } = await renderHook(() => useWatchState(() => viewpoint.scale, [viewpoint]));

  viewpoint.scale = 2000;

  await expect.poll(() => result.current).toBe(2000);
});
