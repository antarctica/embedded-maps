import * as reactiveUtils from '@arcgis/core/core/reactiveUtils.js';
import type MapView from '@arcgis/core/views/MapView';
import type SceneView from '@arcgis/core/views/SceneView';

/** Resolves once every layer on the map has a layer view that has finished updating. */
export async function whenLayersDrawn(view: MapView | SceneView): Promise<void> {
  const layers = view.map?.allLayers.toArray() ?? [];
  const layerViews = await Promise.all(layers.map((layer) => view.whenLayerView(layer)));
  await Promise.all(
    layerViews.map((layerView) => reactiveUtils.whenOnce(() => !layerView.updating)),
  );
}
