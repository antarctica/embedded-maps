import EsriMap from '@arcgis/core/Map';
import type MapView from '@arcgis/core/views/MapView';
import type SceneView from '@arcgis/core/views/SceneView';

import { useCallbackRef } from '@/lib/hooks/useCallbackRef';
import { recoverFromLostContext } from '@/map/recoverFromLostContext';
import { type MapStepResults, runViewSteps } from '@/map/steps';

import { useMapBuild } from './useMapBuild';

function createMap(): EsriMap {
  return new EsriMap();
}

export interface UseMapInitialisationResult<View extends MapView | SceneView> {
  map: EsriMap | null;
  error: Error | null;
  isMapLoading: boolean;
  /** Call when the view is ready: runs the view steps, then `postLoadCb`. */
  handleViewReady: (view: View) => Promise<void>;
}

/**
 * Builds a map once, then finishes it on its view. Works for a MapView or a SceneView: the view
 * type is inferred from the steps that `build` returns.
 */
export function useMapInitialisation<View extends MapView | SceneView>(
  build: (map: EsriMap) => Promise<MapStepResults<View>>,
  postLoadCb?: (view: View) => void,
): UseMapInitialisationResult<View> {
  const { map, viewSteps, isMapLoading, error } = useMapBuild(build, createMap);

  const handleViewReady = useCallbackRef(async (view: View) => {
    recoverFromLostContext(view);
    await runViewSteps(view, viewSteps);
    postLoadCb?.(view);
  });

  return { map, error, isMapLoading, handleViewReady };
}
