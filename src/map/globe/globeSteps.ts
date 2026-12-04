import Basemap from '@arcgis/core/Basemap';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import type EsriMap from '@arcgis/core/Map';
import type SceneView from '@arcgis/core/views/SceneView';

import type { MapParams, MapPoint } from '@/state/urlState';

import { hasAssetParams } from '../showAssets';
import { pointGraphics } from '../showPoints';
import { type MapStep, type MapStepResults, runMapSteps } from '../steps';
import { showGlobeAssets } from './showGlobeAssets';
import { showGlobeBboxes } from './showGlobeBboxes';

export type GlobeStepParams = Pick<MapParams, 'bbox' | 'points' | 'assetIds' | 'assetTypes'>;

function showGlobePoints(points: MapPoint[]): MapStep<SceneView> {
  return (map) => {
    map.add(new GraphicsLayer({ graphics: pointGraphics(points) }));
    return Promise.resolve(undefined);
  };
}

/** The steps the URL asks for on the globe overview, in layer order. */
export function globeSteps(params: GlobeStepParams): MapStep<SceneView>[] {
  const steps: MapStep<SceneView>[] = [];
  if (hasAssetParams(params)) {
    steps.push(showGlobeAssets(params));
  }
  if (params.bbox) {
    steps.push(showGlobeBboxes(params.bbox));
  }
  if (params.points) {
    steps.push(showGlobePoints(params.points));
  }
  return steps;
}

/** Builds the globe overview: a satellite basemap with the URL's assets, boxes and points. */
export function buildGlobe(
  map: EsriMap,
  params: GlobeStepParams,
): Promise<MapStepResults<SceneView>> {
  map.basemap = Basemap.fromId('satellite');
  return runMapSteps(map, globeSteps(params));
}
