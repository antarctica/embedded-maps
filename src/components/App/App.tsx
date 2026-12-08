import * as React from 'react';

import GeometryToolsLoader from '@/lib/arcgis/components/GeometryToolsLoader';
import { ArcPopupProvider } from '@/lib/arcgis/contexts/ArcPopupContext';
import { ArcViewProvider } from '@/lib/arcgis/contexts/ArcViewContext/ArcViewProvider';
import { useMapParams } from '@/state/urlState';

import { Map } from '../Map/Map';

export function App() {
  const {
    // View parameters
    zoom,
    scale,
    centre,
    bbox,
    bboxForceRegionalExtent,
    points,
    portalItemIds,

    // UI Controls
    showZoomButton,
    showResetButton,
    showFullscreenButton,
    theme,

    // Globe overview
    showGlobeOverview,

    // Asset parameters
    assetIds,
    assetTypes,
    assetForcePopup,

    // Overlays
    showGraticule,
  } = useMapParams();

  React.useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <main className="h-full w-full">
      <h1 className="sr-only">British Antarctic Survey Embedded Map Service</h1>
      <GeometryToolsLoader>
        <ArcViewProvider>
          <ArcPopupProvider>
            <Map
              initialAssetIds={assetIds}
              initialAssetTypes={assetTypes}
              initialCenter={centre}
              initialZoom={zoom}
              initialBbox={bbox}
              initialPoints={points}
              initialPortalItemIds={portalItemIds}
              bboxForceRegionalExtent={bboxForceRegionalExtent}
              initialScale={scale}
              showGraticule={showGraticule}
              showGlobeOverview={showGlobeOverview}
              showZoomButton={showZoomButton}
              showResetButton={showResetButton}
              showFullscreenButton={showFullscreenButton}
              initialShowAssetPopup={assetForcePopup}
            />
          </ArcPopupProvider>
        </ArcViewProvider>
      </GeometryToolsLoader>
    </main>
  );
}
