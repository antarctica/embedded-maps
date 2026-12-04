import EsriMap from '@arcgis/core/Map';
import * as React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderHook } from 'vitest-browser-react';

import type { MapStepResults, ViewStep } from '@/map/steps';

import { useMapBuild } from './useMapBuild';

function StrictWrapper({ children }: React.PropsWithChildren): React.ReactElement {
  return <React.StrictMode>{children}</React.StrictMode>;
}

const built = (result: Partial<MapStepResults> = {}): Promise<MapStepResults> =>
  Promise.resolve({ viewSteps: [], errors: [], ...result });

describe('useMapBuild', () => {
  it('builds the map once under StrictMode', async () => {
    const createMap = vi.fn(() => new EsriMap());
    const build = vi.fn(() => built());

    const { result } = await renderHook(() => useMapBuild(build, createMap), {
      wrapper: StrictWrapper,
    });

    await expect.poll(() => result.current.isMapLoading).toBe(false);

    expect(createMap).toHaveBeenCalledTimes(1);
    expect(build).toHaveBeenCalledTimes(1);
    expect(result.current.map).toBe(createMap.mock.results[0]?.value);
  });

  it('returns the view steps and the first error', async () => {
    const viewStep: ViewStep = vi.fn();
    const failure = new Error('layer failed');

    const { result } = await renderHook(() =>
      useMapBuild(
        () => built({ viewSteps: [viewStep], errors: [failure, new Error('second')] }),
        () => new EsriMap(),
      ),
    );

    await expect.poll(() => result.current.isMapLoading).toBe(false);

    expect(result.current.viewSteps).toEqual([viewStep]);
    expect(result.current.error).toBe(failure);
  });
});
