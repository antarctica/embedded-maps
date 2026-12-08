import { when } from '@arcgis/core/core/reactiveUtils.js';
import type MapView from '@arcgis/core/views/MapView';
import type SceneView from '@arcgis/core/views/SceneView';

// The browser can drop the WebGL context under memory pressure. Clearing the fatal error makes
// the view rebuild its canvas.
export function recoverFromLostContext(view: MapView | SceneView): void {
  view.addHandles(
    when(
      () => view.fatalError,
      (error) => {
        console.error(error);
        view.tryFatalErrorRecovery();
      },
    ),
  );
}
