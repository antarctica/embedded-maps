import type EsriMap from '@arcgis/core/Map';
import type MapView from '@arcgis/core/views/MapView';

import { LabelledGraticuleLayer } from '@/lib/arcgis/customlayers/GraticuleLayer/LabelledGraticuleLayerClass';
import { GRATICULE_LIGHT_STYLE } from '@/lib/arcgis/customlayers/GraticuleLayer/styles';
import type { MapCommand } from '@/lib/arcgis/typings/commandtypes';
import { getConstraintsForWkid } from '@/lib/config/basemap';

export class AddGraticuleCommand implements MapCommand {
  private showGraticule: boolean;

  constructor(showGraticule: boolean) {
    this.showGraticule = showGraticule;
  }

  async executeOnMap(map: EsriMap) {
    return {
      executeOnView: async (mapView: MapView) => {
        if (!this.showGraticule) {
          return;
        }
        const constraints = getConstraintsForWkid(mapView?.spatialReference.wkid ?? 4326);
        const graticuleLayer = new LabelledGraticuleLayer({
          title: 'graticule-layer',
          graticuleBounds: {
            minLatitude: constraints.minY,
            maxLatitude: constraints.maxY,
          },
          graticuleStyle: GRATICULE_LIGHT_STYLE,
        });
        map.add(graticuleLayer);
      },
    };
  }
}
