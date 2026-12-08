import { createScaleAwarePolygonLayer } from '@/lib/arcgis/customlayers/ScaleAwarePolygonLayer/createScaleAwarePolygonLayer';
import { getBasemapConfigForMapProjection, type MapProjection } from '@/lib/config/basemap';
import type { BBox } from '@/state/urlState';

import { calculateEnvelopeBbox, createGeometryFromBBox } from './bbox';
import type { MapStep } from './steps';

/** Draws the boxes and frames them, or the whole region when `regional` is set. */
export function showBboxes(
  bboxes: BBox[],
  projection: MapProjection,
  { regional = false }: { regional?: boolean } = {},
): MapStep {
  return (map) => {
    map.add(
      createScaleAwarePolygonLayer({
        title: 'bbox-graphics-layer',
        polygons: bboxes.map((bbox) => createGeometryFromBBox(bbox, projection)),
      }),
    );

    const target = regional
      ? getBasemapConfigForMapProjection(projection).viewExtent
      : createGeometryFromBBox(calculateEnvelopeBbox(bboxes), projection);

    return Promise.resolve(async (view) => {
      await view.goTo({ target }, { animate: false });
    });
  };
}
