import * as projectOperator from '@arcgis/core/geometry/operators/projectOperator.js';
import type Point from '@arcgis/core/geometry/Point.js';
import type SpatialReference from '@arcgis/core/geometry/SpatialReference.js';
import type * as React from 'react';
import { vi } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-react';

import type { MapStep } from '@/map/steps';

import { BlankMap } from './BlankMap';

// For isOnScreen, so its callers need not load it.
await projectOperator.projectLoad();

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

/** Renders `ui` inside a blank map, where `useCurrentMapView()` gives the map's view. */
export async function renderWithBlankMap(
  ui: React.ReactNode,
  { size = defaultMapSize }: { size?: MapSize } = {},
): Promise<{ screen: RenderResult; map: HTMLArcgisMapElement }> {
  const screen = await render(
    <div className="relative" style={{ width: size.width, height: size.height }}>
      <BlankMap>{ui}</BlankMap>
    </div>,
  );
  return { screen, map: await readyMap(screen.container) };
}

/** Runs a map step against the element's map, then its view step, if any, against the view. */
export async function runStep(element: HTMLArcgisMapElement, step: MapStep): Promise<boolean> {
  if (!element.map) throw new Error('arcgis-map has no map');
  const viewStep = await step(element.map);
  await viewStep?.(element.view);
  return viewStep !== undefined;
}

/**
 * Within the map, to a pixel: goTo fits a target exactly, so its edges land on the border.
 * Projects the point with projectOperator first, because toScreen needs a projection engine
 * of the SDK's own that the 5.2 operators do not load.
 */
export function isOnScreen(element: HTMLArcgisMapElement, point: Point): boolean {
  const projected = projectOperator.projectExecute(point, element.view.spatialReference);
  if (projected?.type !== 'point') return false;
  const screenPoint = element.toScreen(projected);
  const within = (value: number, size: number) => value >= -1 && value <= size + 1;
  return (
    !!screenPoint &&
    within(screenPoint.x, element.clientWidth) &&
    within(screenPoint.y, element.clientHeight)
  );
}
