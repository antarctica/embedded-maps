import type SpatialReference from '@arcgis/core/geometry/SpatialReference.js';
import { vi } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-react';

import { BlankMap } from './BlankMap';

export interface MapSize {
  width: number;
  height: number;
}

export const defaultMapSize: MapSize = { width: 800, height: 500 };

export function readyMap(container: HTMLElement): Promise<HTMLArcgisMapElement> {
  return vi.waitUntil(
    () => container.querySelector<HTMLArcgisMapElement>('arcgis-map[data-ready="true"]'),
    { timeout: 30_000, message: 'arcgis-map did not become ready' },
  );
}

export async function renderBlankMap({
  size = defaultMapSize,
  spatialReference,
}: { size?: MapSize; spatialReference?: SpatialReference } = {}): Promise<{
  screen: RenderResult;
  map: HTMLArcgisMapElement;
}> {
  const screen = await render(
    <div className="relative" style={{ width: size.width, height: size.height }}>
      <BlankMap spatialReference={spatialReference} />
    </div>,
  );
  return { screen, map: await readyMap(screen.container) };
}
