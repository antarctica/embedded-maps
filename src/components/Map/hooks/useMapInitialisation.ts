import * as reactiveUtils from '@arcgis/core/core/reactiveUtils';
import EsriMap from '@arcgis/core/Map';
import type MapView from '@arcgis/core/views/MapView';

import { useArcPopup } from '@/lib/arcgis/contexts/ArcPopupContext';
import { useMapBuild } from '@/lib/arcgis/hooks';
import { useCallbackRef } from '@/lib/hooks/useCallbackRef';
import { buildMap } from '@/map/mapSteps';
import { runViewSteps } from '@/map/steps';
import type { BBox, MapPoint } from '@/state/urlState';

function createMap(): EsriMap {
  return new EsriMap();
}

interface UseMapInitializationProps {
  initialAssetIds?: string[];
  initialAssetTypes?: string[];
  initialCenter?: [number, number];
  initialBbox?: BBox[];
  initialPoints?: MapPoint[];
  initialPortalItemIds?: string[];
  bboxForceRegionalExtent?: boolean;
  initialShowAssetPopup?: boolean;
  initialShowGraticule?: boolean;
  postLoadCb?: (view?: MapView) => void;
}

interface UseMapInitializationResult {
  map: EsriMap | null;
  error: Error | null;
  isMapLoading: boolean;
  handleViewReady: (view: MapView) => Promise<void>;
}

export function useMapInitialisation({
  initialAssetIds,
  initialAssetTypes,
  initialCenter,
  initialBbox,
  initialPoints,
  initialPortalItemIds,
  bboxForceRegionalExtent,
  initialShowAssetPopup,
  initialShowGraticule,
  postLoadCb,
}: UseMapInitializationProps): UseMapInitializationResult {
  const { popupRef } = useArcPopup();
  const { map, viewSteps, isMapLoading, error } = useMapBuild(
    (newMap) =>
      buildMap(
        newMap,
        {
          centre: initialCenter,
          bbox: initialBbox,
          bboxForceRegionalExtent: bboxForceRegionalExtent ?? false,
          points: initialPoints,
          portalItemIds: initialPortalItemIds,
          assetIds: initialAssetIds,
          assetTypes: initialAssetTypes,
          assetForcePopup: initialShowAssetPopup ?? false,
          showGraticule: initialShowGraticule ?? false,
        },
        popupRef,
      ),
    createMap,
  );

  const handleViewReady = useCallbackRef(async (view: MapView) => {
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
    await runViewSteps(view, viewSteps);
    postLoadCb?.(view);
  });

  return {
    map,
    error,
    isMapLoading,
    handleViewReady,
  };
}
