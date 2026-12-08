import type EsriMap from '@arcgis/core/Map';
import type MapView from '@arcgis/core/views/MapView';
import type SceneView from '@arcgis/core/views/SceneView';

/** Work that needs the view. */
export type ViewStep<View extends MapView | SceneView = MapView> = (view: View) => Promise<void>;

/** Work on the map before a view exists. Returns a view step when it also needs the view. */
export type MapStep<View extends MapView | SceneView = MapView> = (
  map: EsriMap,
) => Promise<ViewStep<View> | undefined>;

export interface MapStepResults<View extends MapView | SceneView = MapView> {
  viewSteps: ViewStep<View>[];
  errors: Error[];
}

/**
 * Runs each step against the map in order and collects the view steps they return.
 * A failing step is recorded and the others still run, so one bad layer cannot leave
 * the map unbuilt.
 */
export async function runMapSteps<View extends MapView | SceneView>(
  map: EsriMap,
  steps: MapStep<View>[],
): Promise<MapStepResults<View>> {
  const viewSteps: ViewStep<View>[] = [];
  const errors: Error[] = [];

  for (const step of steps) {
    try {
      const viewStep = await step(map);
      if (viewStep) {
        viewSteps.push(viewStep);
      }
    } catch (error) {
      errors.push(error instanceof Error ? error : new Error('A map step failed'));
    }
  }

  return { viewSteps, errors };
}

/** Runs view steps one after another, in the order the map steps returned them. */
export async function runViewSteps<View extends MapView | SceneView>(
  view: View,
  steps: ViewStep<View>[],
): Promise<void> {
  for (const step of steps) {
    await step(view);
  }
}
