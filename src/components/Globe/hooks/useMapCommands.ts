import type EsriMap from '@arcgis/core/Map';
import type SceneView from '@arcgis/core/views/SceneView';
import { useMemo } from 'react';

import { type MapCommand, type SceneViewExecuter } from '@/lib/arcgis/typings/commandtypes';
import { executeMapCommands } from '@/lib/arcgis/util/executeMapCommands';
import type { MapStepResults } from '@/map/steps';
import { BBox, MapPoint } from '@/state/urlState';

import { AddAssetLayerCommand } from '../commands/AddAssetLayerCommand';
import { AddBboxVisualizationCommand } from '../commands/AddBboxVisualizationCommand';
import { AddPointsLayerCommand } from '../commands/AddPointsLayerCommand';
import { SetupGlobeMapCommand } from '../commands/SetupGlobeMapCommand';

interface UseMapCommandsProps {
  initialAssetIds?: string[];
  initialBbox?: BBox[];
  initialPoints?: MapPoint[];
  initialAssetTypes?: string[];
}

export function useMapCommands({
  initialAssetIds,
  initialBbox,
  initialPoints,
  initialAssetTypes,
}: UseMapCommandsProps): MapCommand[] {
  return useMemo((): MapCommand[] => {
    const commands: MapCommand[] = [new SetupGlobeMapCommand()];

    if (
      (initialAssetIds && initialAssetIds.length) ||
      (initialAssetTypes && initialAssetTypes.length)
    ) {
      commands.push(
        new AddAssetLayerCommand({ assetIds: initialAssetIds, assetTypes: initialAssetTypes }),
      );
    }

    if (initialBbox) {
      commands.push(new AddBboxVisualizationCommand(initialBbox));
    }

    if (initialPoints) {
      commands.push(new AddPointsLayerCommand(initialPoints));
    }
    return commands;
  }, [initialAssetIds, initialAssetTypes, initialBbox, initialPoints]);
}

/** Runs the globe's commands as a map build. The globe moves to map steps in Phase 4c. */
export async function runGlobeCommands(
  map: EsriMap,
  commands: MapCommand[],
): Promise<MapStepResults<SceneView>> {
  const { viewCommands, errors } = await executeMapCommands(map, commands);
  return {
    viewSteps: viewCommands.map((command) => async (view: SceneView) => {
      await (command.executeOnView as SceneViewExecuter)(view);
    }),
    errors,
  };
}
