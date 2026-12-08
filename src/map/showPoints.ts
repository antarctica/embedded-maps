import Point from '@arcgis/core/geometry/Point';
import Graphic from '@arcgis/core/Graphic';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';

import { DEFAULT_POINT_SYMBOL } from '@/lib/config/layerStyles';
import type { MapPoint } from '@/state/urlState';
import { isCoordinatePair } from '@/state/urlState';

import { lonLat } from './resolveProjection';
import type { MapStep } from './steps';

function pointSymbol(point: MapPoint) {
  if (isCoordinatePair(point)) {
    return DEFAULT_POINT_SYMBOL;
  }
  const symbol = DEFAULT_POINT_SYMBOL.clone();
  if (point.color) {
    symbol.color = point.color;
  }
  if (point.size) {
    symbol.size = point.size;
  }
  return symbol;
}

/** A graphic for each point, in its own colour and size when it gives them. */
export function pointGraphics(points: MapPoint[]): Graphic[] {
  return points.map((point) => {
    const [longitude, latitude] = lonLat(point);
    return new Graphic({
      geometry: new Point({ longitude, latitude }),
      symbol: pointSymbol(point),
    });
  });
}

/** Draws the points and frames them. */
export function showPoints(points: MapPoint[]): MapStep {
  return (map) => {
    const graphics = pointGraphics(points);
    map.add(new GraphicsLayer({ title: 'point-graphics-layer', graphics }));

    return Promise.resolve(async (view) => {
      await view.goTo({ target: graphics }, { animate: false });
    });
  };
}
