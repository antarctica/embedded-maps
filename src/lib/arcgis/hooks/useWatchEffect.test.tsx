import Viewpoint from '@arcgis/core/Viewpoint';
import { describe, expect, it } from 'vitest';
import { renderHook } from 'vitest-browser-react';

import { useArcState, useWatchState } from './useWatchEffect';

describe('useWatchState', () => {
  it('returns the current value on the first render', async () => {
    const viewpoint = new Viewpoint({ scale: 1000 });
    const renders: number[] = [];

    await renderHook(() => {
      const scale = useWatchState(() => viewpoint.scale, [viewpoint]);
      renders.push(scale);
    });

    expect(renders[0]).toBe(1000);
  });

  it('re-renders when the watched property changes', async () => {
    const viewpoint = new Viewpoint({ scale: 1000 });

    const { result, act } = await renderHook(() =>
      useWatchState(() => viewpoint.scale, [viewpoint]),
    );

    await act(() => {
      viewpoint.scale = 2000;
    });

    await expect.poll(() => result.current).toBe(2000);
  });
});

describe('useArcState', () => {
  it('writes back to the accessor and reflects the new value', async () => {
    const viewpoint = new Viewpoint({ rotation: 0 });

    const { result, act } = await renderHook(() => useArcState(viewpoint, 'rotation'));

    await act(() => {
      result.current[1](45);
    });

    expect(viewpoint.rotation).toBe(45);
    await expect.poll(() => result.current[0]).toBe(45);
  });

  it('resolves functional updates against the accessor value', async () => {
    const viewpoint = new Viewpoint({ rotation: 10 });

    const { result, act } = await renderHook(() => useArcState(viewpoint, 'rotation'));

    await act(() => {
      result.current[1]((rotation) => rotation + 5);
    });

    expect(viewpoint.rotation).toBe(15);
    await expect.poll(() => result.current[0]).toBe(15);
  });
});
