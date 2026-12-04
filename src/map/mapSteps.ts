import Basemap from '@arcgis/core/Basemap';
import type EsriMap from '@arcgis/core/Map';

import type { WhenPopupMounted } from '@/lib/arcgis/contexts/ArcPopupContext';
import { getBasemapConfigForMapProjection, type MapProjection } from '@/lib/config/basemap';
import type { MapParams } from '@/state/urlState';

import { addGraticule } from './addGraticule';
import { addPortalLayers } from './addPortalLayers';
import { applyRegion } from './applyRegion';
import { centreOn } from './centreOn';
import { type MapLocation, resolveLocation, resolveProjection } from './resolveProjection';
import {
  assetEnvelope,
  findAssets,
  type FoundAssets,
  hasAssetParams,
  showAssets,
} from './showAssets';
import { showBboxes } from './showBboxes';
import { showPoints } from './showPoints';
import { type MapStep, type MapStepResults, runMapSteps } from './steps';

export type MapStepParams = Pick<
  MapParams,
  | 'centre'
  | 'bbox'
  | 'bboxForceRegionalExtent'
  | 'points'
  | 'portalItemIds'
  | 'assetIds'
  | 'assetTypes'
  | 'assetForcePopup'
  | 'showGraticule'
>;

interface MapStepContext {
  location: MapLocation;
  projection: MapProjection;
  assets?: FoundAssets;
  whenPopupMounted?: WhenPopupMounted;
}

/** The steps the URL asks for, in layer order. Only the step for the location frames the view. */
export function mapSteps(
  params: MapStepParams,
  { location, projection, assets, whenPopupMounted }: MapStepContext,
): MapStep[] {
  const steps: MapStep[] = [];

  if (location.kind === 'centre') {
    steps.push(centreOn(location.centre));
  }
  if (assets) {
    steps.push(
      showAssets(assets, {
        frame: location.kind === 'assets',
        openPopup: params.assetForcePopup,
        whenPopupMounted,
      }),
    );
  }
  if (params.bbox) {
    steps.push(showBboxes(params.bbox, projection, { regional: params.bboxForceRegionalExtent }));
  } else if (params.points) {
    steps.push(showPoints(params.points));
  }
  if (params.portalItemIds?.length) {
    steps.push(addPortalLayers(params.portalItemIds));
  }
  if (params.showGraticule) {
    steps.push(addGraticule(projection));
  }

  return steps;
}

/**
 * Builds the map the URL asks for: finds any assets, chooses the projection once, sets its
 * basemap, then runs the steps. The first view step rotates and constrains the view.
 */
export async function buildMap(
  map: EsriMap,
  params: MapStepParams,
  whenPopupMounted?: WhenPopupMounted,
): Promise<MapStepResults> {
  const assets = hasAssetParams(params) ? await findAssets(params) : undefined;
  const location = resolveLocation(params, assets && assetEnvelope(assets.features));
  const projection = resolveProjection(location);
  const region = getBasemapConfigForMapProjection(projection);
  // A new basemap for each map: destroying a map destroys its basemap and the basemap's portal
  // item, and a clone shares the portal item.
  map.basemap = new Basemap({ portalItem: { id: region.basemap.portalItem?.id } });

  const { viewSteps, errors } = await runMapSteps(
    map,
    mapSteps(params, { location, projection, assets, whenPopupMounted }),
  );
  return { viewSteps: [applyRegion(region), ...viewSteps], errors };
}
