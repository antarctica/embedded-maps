import SpatialReference from '@arcgis/core/geometry/SpatialReference';
import type Graphic from '@arcgis/core/Graphic';
import FeatureLayer from '@arcgis/core/layers/FeatureLayer';

import type { WhenPopupMounted } from '@/lib/arcgis/contexts/ArcPopupContext';
import { isEsriPoint } from '@/lib/arcgis/util/geometry';
import {
  ASSETIDFIELDNAME,
  ASSETLAYERMAPID,
  ASSETLAYERPORTALID,
  ASSETTYPEFIELDNAME,
} from '@/lib/config/assetLayer';
import { isDefined } from '@/lib/types/typeGuards';
import type { BBox, MapParams } from '@/state/urlState';

import { calculateEnvelopeBbox } from './bbox';
import type { MapStep } from './steps';

export type AssetParams = Pick<MapParams, 'assetIds' | 'assetTypes'>;

export interface FoundAssets {
  layer: FeatureLayer;
  features: Graphic[];
}

export function hasAssetParams({ assetIds, assetTypes }: AssetParams): boolean {
  return Boolean(assetIds?.length) || Boolean(assetTypes?.length);
}

export function assetWhereClause({ assetIds, assetTypes }: AssetParams): string {
  const clauses: string[] = [];
  if (assetIds?.length) {
    clauses.push(`${ASSETIDFIELDNAME} IN (${assetIds.map((id) => `'${id}'`).join(', ')})`);
  }
  if (assetTypes?.length) {
    clauses.push(`${ASSETTYPEFIELDNAME} IN (${assetTypes.map((type) => `'${type}'`).join(', ')})`);
  }
  return clauses.length > 1 ? `(${clauses.join(' OR ')})` : (clauses[0] ?? '');
}

/**
 * Queries the asset layer for the assets asked for. Runs before the map is built, because
 * where they are can decide the projection. A failed query finds nothing: the map still opens.
 */
export async function findAssets(params: AssetParams): Promise<FoundAssets> {
  const where = assetWhereClause(params);
  const layer = new FeatureLayer({
    id: ASSETLAYERMAPID,
    title: 'asset-layer',
    portalItem: { id: ASSETLAYERPORTALID },
    definitionExpression: where,
  });

  try {
    const query = layer.createQuery();
    query.where = where;
    query.returnGeometry = true;
    query.outFields = ['*'];
    query.outSpatialReference = SpatialReference.WGS84;
    const { features } = await layer.queryFeatures(query);
    return { layer, features };
  } catch (error) {
    console.error(error);
    return { layer, features: [] };
  }
}

/** The envelope of the assets' positions, or undefined when none has a point geometry. */
export function assetEnvelope(features: Graphic[]): BBox | undefined {
  const points = features
    .map((feature) => feature.geometry)
    .filter(isDefined)
    .filter(isEsriPoint);
  if (points.length === 0) {
    return undefined;
  }
  return calculateEnvelopeBbox(
    points.map((point) => {
      const longitude = point.longitude ?? 0;
      const latitude = point.latitude ?? 0;
      return [longitude, latitude, longitude, latitude];
    }),
  );
}

interface ShowAssetsOptions {
  /** Frame the assets. False when another location decides the view. */
  frame: boolean;
  openPopup: boolean;
  whenPopupMounted?: WhenPopupMounted;
}

/** Adds the asset layer. When assets were found, frames them and can open their popup. */
export function showAssets(
  { layer, features }: FoundAssets,
  { frame, openPopup, whenPopupMounted }: ShowAssetsOptions,
): MapStep {
  return (map) => {
    map.add(layer);
    if (features.length === 0) {
      return Promise.resolve(undefined);
    }

    return Promise.resolve(async (view) => {
      await view.when();
      if (frame) {
        await view.goTo({ target: features }, { animate: false });
      }
      // Open the slotted arcgis-popup rather than view.openPopup(), which uses the view's
      // internal popup and renders beneath the map controls.
      if (openPopup && whenPopupMounted) {
        const popup = await whenPopupMounted();
        popup.highlightDisabled = true;
        popup.updateLocationEnabled = true;
        popup.features = features;
        const [first] = features;
        popup.location = first?.geometry?.type === 'point' ? first.geometry : undefined;
        popup.open = true;
      }
    });
  };
}
