import '@arcgis/map-components/components/arcgis-map';

import SpatialReference from '@arcgis/core/geometry/SpatialReference.js';
import TileInfo from '@arcgis/core/layers/support/TileInfo.js';
import MapViewConstraints from '@arcgis/core/views/2d/MapViewConstraints.js';
import * as React from 'react';

import { ArcInternalViewProvider } from '@/lib/arcgis/contexts/InternalViewContext/ArcInternalViewProvider';

// Without zoom levels a blank map reports zoom -1 and has no zoom limits.
function zoomLevels(): MapViewConstraints {
  return new MapViewConstraints({
    lods: TileInfo.create().lods,
    snapToZoom: false,
  });
}

interface BlankMapProps {
  spatialReference?: SpatialReference;
  /** Rendered inside the map once its view is ready, with the view as the current view. */
  children?: React.ReactNode;
}

// A real map view with no basemap or layers.
export function BlankMap({
  spatialReference = SpatialReference.WebMercator,
  children,
}: BlankMapProps): React.ReactElement {
  const [element, setElement] = React.useState<HTMLArcgisMapElement | null>(null);
  const ready = element !== null;
  const [constraints] = React.useState(zoomLevels);

  return (
    <arcgis-map
      className="absolute inset-0"
      spatialReference={spatialReference}
      center={[0, 0]}
      zoom={1}
      constraints={constraints}
      data-ready={String(ready)}
      onarcgisViewReadyChange={(event) => {
        setElement(event.target.ready ? event.target : null);
      }}
    >
      {element && <ArcInternalViewProvider view={element.view}>{children}</ArcInternalViewProvider>}
    </arcgis-map>
  );
}
