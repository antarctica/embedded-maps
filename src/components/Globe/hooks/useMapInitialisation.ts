import * as reactiveUtils from '@arcgis/core/core/reactiveUtils';
import EsriMap from '@arcgis/core/Map';
import type SceneView from '@arcgis/core/views/SceneView';

import { useMapBuild } from '@/lib/arcgis/hooks';
import type { SceneViewExecuter } from '@/lib/arcgis/typings/commandtypes';
import { executeMapCommands } from '@/lib/arcgis/util/executeMapCommands';
import { useCallbackRef } from '@/lib/hooks/useCallbackRef';
import type { MapStepResults } from '@/map/steps';
import type { BBox, MapPoint } from '@/state/urlState';

import { useMapCommands } from './useMapCommands';

function createMap(): EsriMap {
  return new EsriMap();
}

interface UseMapInitializationProps {
  initialAssetIds?: string[];
  initialAssetTypes?: string[];
  initialBbox?: BBox[];
  initialPoints?: MapPoint[];
  postLoadCb?: (view: SceneView) => void;
}

interface UseMapInitializationResult {
  map: EsriMap | null;
  error: Error | null;
  isMapLoading: boolean;
  handleViewReady: (view: SceneView) => Promise<void>;
}

export function useMapInitialisation({
  initialAssetIds,
  initialAssetTypes,
  initialBbox,
  initialPoints,
  postLoadCb,
}: UseMapInitializationProps): UseMapInitializationResult {
  const commands = useMapCommands({
    initialAssetIds,
    initialAssetTypes,
    initialBbox,
    initialPoints,
  });
  // The globe still runs commands until it moves to map steps.
  const { map, viewSteps, isMapLoading, error } = useMapBuild(
    async (newMap): Promise<MapStepResults<SceneView>> => {
      const { viewCommands, errors } = await executeMapCommands(newMap, commands);
      return {
        viewSteps: viewCommands.map((command) => async (view: SceneView) => {
          await (command.executeOnView as SceneViewExecuter)(view);
        }),
        errors,
      };
    },
    createMap,
  );

  const handleViewReady = useCallbackRef(async (view: SceneView) => {
    const fatalErrorHandler = reactiveUtils.when(
      () => view.fatalError,
      () => {
        // A fatal error can occur if the webgl context is cleaned up, for example when the browser
        // does automatic memory management. There is a built in method to recover from this.
        console.error('Fatal Error! View has lost its WebGL context. Attempting to recover...');
        view.tryFatalErrorRecovery();
      },
    );
    view.addHandles(fatalErrorHandler);
    await Promise.all(viewSteps.map((step) => step(view)));
    postLoadCb?.(view);
  });

  return {
    map,
    error,
    isMapLoading,
    handleViewReady,
  };
}
