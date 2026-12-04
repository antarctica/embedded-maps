import { LabelledGraticuleLayer } from '@/lib/arcgis/customlayers/GraticuleLayer/LabelledGraticuleLayerClass';
import { GRATICULE_LIGHT_STYLE } from '@/lib/arcgis/customlayers/GraticuleLayer/styles';
import { getBasemapConfigForMapProjection, type MapProjection } from '@/lib/config/basemap';

import type { MapStep } from './steps';

/** Adds a labelled graticule over the latitudes the projection's region covers. */
export function addGraticule(projection: MapProjection): MapStep {
  return (map) => {
    const { minY, maxY } = getBasemapConfigForMapProjection(projection).constraints.bbox;
    map.add(
      new LabelledGraticuleLayer({
        title: 'graticule-layer',
        graticuleBounds: { minLatitude: minY, maxLatitude: maxY },
        graticuleStyle: GRATICULE_LIGHT_STYLE,
      }),
    );
    return Promise.resolve(undefined);
  };
}
