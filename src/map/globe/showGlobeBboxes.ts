import Point from '@arcgis/core/geometry/Point';
import Graphic from '@arcgis/core/Graphic';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import FillSymbol3DLayer from '@arcgis/core/symbols/FillSymbol3DLayer.js';
import MeshSymbol3D from '@arcgis/core/symbols/MeshSymbol3D.js';
import SimpleLineSymbol from '@arcgis/core/symbols/SimpleLineSymbol';
import SimpleMarkerSymbol from '@arcgis/core/symbols/SimpleMarkerSymbol';
import type SceneView from '@arcgis/core/views/SceneView';

import type { BBox } from '@/state/urlState';

import { createMeshGeometryFromBBox } from '../bbox';
import type { MapStep } from '../steps';

/** Below this area, in square degrees, a box shows as a point at its centre. */
const AREA_THRESHOLD = 20;

function area([minX, minY, maxX, maxY]: BBox): number {
  return Math.abs((maxX - minX) * (maxY - minY));
}

function bboxGraphics(bbox: BBox): Graphic[] {
  if (area(bbox) > AREA_THRESHOLD) {
    // A mesh follows the globe's curve, including over a pole or the antimeridian.
    const { mesh, outline } = createMeshGeometryFromBBox(bbox);
    return [
      new Graphic({
        geometry: mesh,
        symbol: new MeshSymbol3D({
          symbolLayers: [new FillSymbol3DLayer({ material: { color: [255, 0, 0, 0.4] } })],
        }),
      }),
      new Graphic({ geometry: outline, symbol: new SimpleLineSymbol({ color: 'red', width: 3 }) }),
    ];
  }

  const [minX, minY, maxX, maxY] = bbox;
  return [
    new Graphic({
      geometry: new Point({ longitude: (minX + maxX) / 2, latitude: (minY + maxY) / 2 }),
      symbol: new SimpleMarkerSymbol({
        color: '#CC0033',
        outline: { width: 1, color: 'white' },
        size: 6,
      }),
    }),
  ];
}

/** Draws large boxes as a shaded area with an outline, and small ones as a point. */
export function showGlobeBboxes(bboxes: BBox[]): MapStep<SceneView> {
  return (map) => {
    map.add(
      new GraphicsLayer({ id: 'bboxVisualizationLayer', graphics: bboxes.flatMap(bboxGraphics) }),
    );
    return Promise.resolve(undefined);
  };
}
