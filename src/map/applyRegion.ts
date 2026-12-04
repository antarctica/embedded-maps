import TileLayer from '@arcgis/core/layers/TileLayer';

import type { BasemapConfig } from '@/lib/config/basemap';

import type { ViewStep } from './steps';

/** Rotates and constrains the view to the region whose basemap the map uses. */
export function applyRegion(region: BasemapConfig): ViewStep {
  return (view) => {
    view.rotation = region.rotation;

    // Resample the basemap tiles, so zooming past their last level stays sharp-edged.
    view.map?.basemap?.baseLayers.forEach((layer) => {
      if (layer instanceof TileLayer) {
        layer.resampling = true;
      }
    });

    view.constraints = {
      geometry: region.viewExtent,
      snapToZoom: true,
      rotationEnabled: false,
    };
    return Promise.resolve();
  };
}
