import type MapView from '@arcgis/core/views/MapView';
import { describe, expect, test, vi } from 'vitest';
import { renderHook } from 'vitest-browser-react';

import type { ViewStep } from '@/map/steps';
import { renderBlankMap } from '@/test/map';

import { useMapInitialisation } from './useMapInitialisation';

describe('useMapInitialisation', () => {
  test('runs the view steps in order, then calls back with the view', async () => {
    const { map: element } = await renderBlankMap();
    const ran: string[] = [];
    const step =
      (name: string): ViewStep =>
      () => {
        ran.push(name);
        return Promise.resolve();
      };
    const postLoadCb = vi.fn((view: MapView) => {
      ran.push(`loaded ${view.type}`);
    });

    const { result } = await renderHook(() =>
      useMapInitialisation(
        () => Promise.resolve({ viewSteps: [step('first'), step('second')], errors: [] }),
        postLoadCb,
      ),
    );
    await expect.poll(() => result.current.isMapLoading).toBe(false);
    await result.current.handleViewReady(element.view);

    expect(ran).toEqual(['first', 'second', 'loaded 2d']);
    expect(postLoadCb).toHaveBeenCalledWith(element.view);
  });
});
