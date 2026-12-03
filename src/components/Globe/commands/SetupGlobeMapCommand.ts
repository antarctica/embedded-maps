import Basemap from '@arcgis/core/Basemap';
import type EsriMap from '@arcgis/core/Map';

import type { MapCommand } from '@/lib/arcgis/typings/commandtypes';

export class SetupGlobeMapCommand implements MapCommand {
  async executeOnMap(map: EsriMap) {
    map.basemap = Basemap.fromId('satellite');
  }
}
