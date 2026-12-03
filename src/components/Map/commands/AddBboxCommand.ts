import Graphic from '@arcgis/core/Graphic';
import type EsriMap from '@arcgis/core/Map';
import SimpleFillSymbol from '@arcgis/core/symbols/SimpleFillSymbol';
import type MapView from '@arcgis/core/views/MapView';

import { ScaleAwarePolygonLayer } from '@/lib/arcgis/customlayers/ScaleAwarePolygonLayer/ScaleAwarePolygonLayer';
import type { MapCommand } from '@/lib/arcgis/typings/commandtypes';
import { getBasemapConfigForMapProjection, getMapProjectionFromBbox } from '@/lib/config/basemap';
import type { BBox } from '@/lib/config/schema';

import { calculateEnvelopeBbox, createGeometryFromBBox } from '../utils/bboxUtils';
import { applyBasemapConstraints } from '../utils/mapViewUtils';

export class AddBboxCommand implements MapCommand {
  private bboxGraphicsLayer = new ScaleAwarePolygonLayer({
    title: 'bbox-graphics-layer',
  });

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

    for (const bbox of this.bbox) {
      const bboxPolygonGraphic = new Graphic({
        geometry: createGeometryFromBBox(bbox, mapProjection),
        symbol: new SimpleFillSymbol({
          color: [204, 0, 51, 0.2], // #CC0033 @ 80% opacity
          outline: {
            color: [204, 0, 51, 1], // #CC0033
            width: 1,
          },
        }),
      });

      this.bboxGraphicsLayer.add(bboxPolygonGraphic);
    }

    map.add(this.bboxGraphicsLayer);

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
