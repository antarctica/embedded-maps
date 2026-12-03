import type EsriMap from '@arcgis/core/Map';
import type MapView from '@arcgis/core/views/MapView';

import type { MapCommand } from '@/lib/arcgis/typings/commandtypes';
import {
  getBasemapConfigForMapProjection,
  getMapProjectionFromPosition,
} from '@/lib/config/basemap';

import { applyBasemapConstraints } from '../utils/mapViewUtils';

export class MapCenterCommand implements MapCommand {
  private center: [number, number];

  constructor(center: [number, number]) {
    this.center = center;
  }

  async executeOnMap(map: EsriMap) {
    const mapProjection = getMapProjectionFromPosition(this.center);
    const basemapConfig = getBasemapConfigForMapProjection(mapProjection);
    map.basemap = basemapConfig.basemap;

    return {
      executeOnView: async (mapView: MapView) => {
        mapView.set('rotation', basemapConfig.rotation);
        applyBasemapConstraints(mapView, basemapConfig);
        await mapView.goTo({ target: this.center }, { animate: false });
      },
    };
  }
}
