import type MapView from '@arcgis/core/views/MapView';
import type SceneView from '@arcgis/core/views/SceneView';
import * as React from 'react';

import { ArcViewContext } from '../contexts/ArcViewContext/ArcViewContext';

export function useCreateView(id?: string) {
  const [view, setView] = React.useState<MapView | SceneView>();

  const internalId = React.useId();
  const mapId = id ?? internalId;

  const mountedViewsContext = React.useContext(ArcViewContext);
  const { onViewMount, onViewUnmount } = mountedViewsContext ?? {};

  const onViewReady = React.useCallback(
    (view: MapView | SceneView) => {
      setView(view);
      onViewMount?.(view, mapId);
    },
    [mapId, onViewMount],
  );

  React.useEffect(
    () => () => {
      onViewUnmount?.(mapId);
    },
    [mapId, onViewUnmount],
  );

  return { view, mapId, onViewReady };
}
