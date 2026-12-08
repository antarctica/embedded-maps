import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import SimpleRenderer from '@arcgis/core/renderers/SimpleRenderer';
import SimpleMarkerSymbol from '@arcgis/core/symbols/SimpleMarkerSymbol';
import type SceneView from '@arcgis/core/views/SceneView';

import { ASSETLAYERMAPID, ASSETLAYERPORTALID } from '@/lib/config/assetLayer';

import { type AssetParams, assetWhereClause } from '../showAssets';
import type { MapStep } from '../steps';

/** Adds the asset layer, filtered to the assets asked for, as small red markers. */
export function showGlobeAssets(params: AssetParams): MapStep<SceneView> {
  return (map) => {
    map.add(
      new FeatureLayer({
        id: ASSETLAYERMAPID,
        portalItem: { id: ASSETLAYERPORTALID },
        definitionExpression: assetWhereClause(params),
        labelingInfo: [],
        renderer: new SimpleRenderer({
          symbol: new SimpleMarkerSymbol({
            color: '#CC0033',
            outline: { width: 1, color: 'white' },
            size: 6,
          }),
        }),
      }),
    );
    return Promise.resolve(undefined);
  };
}
