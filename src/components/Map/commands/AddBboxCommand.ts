import type EsriMap from '@arcgis/core/Map';
import type MapView from '@arcgis/core/views/MapView';

import { createScaleAwarePolygonLayer } from '@/lib/arcgis/customlayers/ScaleAwarePolygonLayer/createScaleAwarePolygonLayer';
import type { MapCommand } from '@/lib/arcgis/typings/commandtypes';
import { getBasemapConfigForMapProjection, getMapProjectionFromBbox } from '@/lib/config/basemap';
import type { BBox } from '@/lib/config/schema';

import { calculateEnvelopeBbox, createGeometryFromBBox } from '../utils/bboxUtils';
import { applyBasemapConstraints } from '../utils/mapViewUtils';

export class AddBboxCommand implements MapCommand {
  private bbox: BBox[];
  private showRegion?: boolean;

  constructor(bbox: BBox[], showRegion?: boolean) {
    this.bbox = bbox;
    this.showRegion = showRegion;
  }

  async executeOnMap(map: EsriMap) {
    const envelopeBbox = calculateEnvelopeBbox(this.bbox);
    const mapProjection = getMapProjectionFromBbox(envelopeBbox);
    const basemapConfig = getBasemapConfigForMapProjection(mapProjection);
    map.basemap = basemapConfig.basemap;

    map.add(
      createScaleAwarePolygonLayer({
        title: 'bbox-graphics-layer',
        polygons: this.bbox.map((bbox) => createGeometryFromBBox(bbox, mapProjection)),
      }),
    );

    return {
      executeOnView: async (mapView: MapView) => {
        mapView.set('rotation', basemapConfig.rotation);
        applyBasemapConstraints(mapView, basemapConfig);
        if (this.showRegion) {
          await mapView.goTo({ target: basemapConfig.viewExtent }, { animate: false });
        } else {
          const bboxGeometry = createGeometryFromBBox(envelopeBbox, mapProjection);
          await mapView.goTo({ target: bboxGeometry }, { animate: false });
        }
      },
    };
  }
}
