import type EsriMap from '@arcgis/core/Map';
import type MapView from '@arcgis/core/views/MapView';
import type SceneView from '@arcgis/core/views/SceneView';
import * as React from 'react';

import { useCallbackRef } from '@/lib/hooks/useCallbackRef';
import type { MapStepResults, ViewStep } from '@/map/steps';

interface MapBuild<View extends MapView | SceneView> {
  key: string;
  map: EsriMap;
  viewSteps: ViewStep<View>[];
  error: Error | null;
}

export interface UseMapBuildResult<View extends MapView | SceneView> {
  map: EsriMap | null;
  /** Steps still waiting for a view. */
  viewSteps: ViewStep<View>[];
  isMapLoading: boolean;
  error: Error | null;
}

const NO_STEPS: never[] = [];

/**
 * Builds a map once per rebuild key. Pass whatever the map depends on as the key; a build
 * already in flight for that key is never started twice. The map goes to a view, which
 * destroys it, so callers do not own it.
 */
export function useMapBuild<View extends MapView | SceneView = MapView>(
  build: (map: EsriMap) => Promise<MapStepResults<View>>,
  createMap: () => EsriMap,
  rebuildKey = 'default',
): UseMapBuildResult<View> {
  const [current, setCurrent] = React.useState<MapBuild<View> | null>(null);
  const buildingKey = React.useRef<string | null>(null);
  const runBuild = useCallbackRef(build);
  const create = useCallbackRef(createMap);

  React.useEffect(() => {
    if (buildingKey.current === rebuildKey) return;
    buildingKey.current = rebuildKey;

    const map = create();
    void runBuild(map).then(({ viewSteps, errors }) => {
      // Superseded by a later key
      if (buildingKey.current !== rebuildKey) return;

      setCurrent({ key: rebuildKey, map, viewSteps, error: errors[0] ?? null });
    });
  }, [rebuildKey, create, runBuild]);

  const built = current?.key === rebuildKey ? current : null;

  return {
    map: built?.map ?? null,
    viewSteps: built?.viewSteps ?? NO_STEPS,
    error: built?.error ?? null,
    isMapLoading: built === null,
  };
}
