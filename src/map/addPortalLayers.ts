import Layer from '@arcgis/core/layers/Layer';
import PortalItem from '@arcgis/core/portal/PortalItem';

import type { MapStep } from './steps';

/** Adds a layer for each portal item, in the order given. */
export function addPortalLayers(portalItemIds: string[]): MapStep {
  return async (map) => {
    const layers = await Promise.all(
      portalItemIds.map((id) => Layer.fromPortalItem({ portalItem: new PortalItem({ id }) })),
    );
    layers.forEach((layer, index) => {
      if (!layer.id) {
        layer.id = `portal-layer-${String(index)}`;
      }
      map.add(layer);
    });
    return undefined;
  };
}
