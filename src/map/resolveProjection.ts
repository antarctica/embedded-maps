import {
  getMapProjectionFromBbox,
  getMapProjectionFromPosition,
  type MapProjection,
} from '@/lib/config/basemap';
import { DEFAULT_CENTER } from '@/lib/config/mapParamDefaults';
import type { BBox, CoordinatePair, MapParams, MapPoint } from '@/state/urlState';
import { isCoordinatePair } from '@/state/urlState';

import { calculateEnvelopeBbox } from './bbox';

/** What decides the map's projection and its first view. */
export type MapLocation =
  | { kind: 'bbox' | 'points' | 'assets'; envelope: BBox }
  | { kind: 'centre'; centre: CoordinatePair };

export type LocationParams = Pick<MapParams, 'bbox' | 'points' | 'centre'>;

export function pointsEnvelope(points: MapPoint[]): BBox {
  return calculateEnvelopeBbox(
    points.map((point) => {
      const [lon, lat] = lonLat(point);
      return [lon, lat, lon, lat];
    }),
  );
}

export function lonLat(point: MapPoint): CoordinatePair {
  return isCoordinatePair(point) ? point : [point.longitude, point.latitude];
}

/**
 * Picks the one location the map opens on: bbox, then points, then assets, then centre.
 * The URL state already drops bbox and centre when assets are asked for, so points beside
 * assets decide the view. Assets that were asked for but not found fall back to the default
 * centre.
 */
export function resolveLocation(params: LocationParams, assetEnvelope?: BBox): MapLocation {
  if (params.bbox) {
    return { kind: 'bbox', envelope: calculateEnvelopeBbox(params.bbox) };
  }
  if (params.points) {
    return { kind: 'points', envelope: pointsEnvelope(params.points) };
  }
  if (assetEnvelope) {
    return { kind: 'assets', envelope: assetEnvelope };
  }
  return { kind: 'centre', centre: params.centre ?? DEFAULT_CENTER };
}

/** One projection for the whole map, chosen before the view exists. */
export function resolveProjection(location: MapLocation): MapProjection {
  return location.kind === 'centre'
    ? getMapProjectionFromPosition(location.centre)
    : getMapProjectionFromBbox(location.envelope);
}
